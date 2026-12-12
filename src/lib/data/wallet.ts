import 'server-only'
import { parseAbi, pad, type Address, type Hex } from 'viem'
import { db, kvGet, kvSet } from './db'
import { client, scanLogs, blockTimestamps, LOGS, hasAlchemy, RPC_URL } from './rpc'
import { tokens, balances } from './registry'
import type { RawTransfer } from '../engine/attribution'

export const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' as const
type Cursor = { to: number; from: number; mode: 'alchemy' | 'rpc'; scope: string[] | 'all' }

const decCache = new Map<string, number>()
async function decimalsOf(addrs: string[], b20: Set<string>) {
  const need = addrs.filter(a => !decCache.has(a) && !b20.has(a))
  if (need.length) {
    const r = await client.multicall({ contracts: need.map(a => ({ address: a as Address, abi: parseAbi(['function decimals() view returns (uint8)']), functionName: 'decimals' as const })), allowFailure: true })
    need.forEach((a, i) => decCache.set(a, r[i].status === 'success' ? Number(r[i].result) : 18))
  }
  return (a: string) => b20.has(a) ? 8 : decCache.get(a) ?? 18
}

const insert = () => db.prepare('INSERT OR IGNORE INTO transfer VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')

/** Alchemy: the wallet's whole ERC-20 history in a handful of calls. */
async function syncAlchemy(w: string, fromBlock: number, b20: Set<string>) {
  const all: any[] = []
  for (const dir of ['fromAddress', 'toAddress']) {
    let pageKey: string | undefined
    do {
      const r: any = await client.request({ method: 'alchemy_getAssetTransfers', params: [{ fromBlock: `0x${fromBlock.toString(16)}`, toBlock: 'latest', [dir]: w, category: ['erc20'], withMetadata: true, excludeZeroValue: true, maxCount: '0x3e8', ...(pageKey ? { pageKey } : {}) }] } as any)
      all.push(...r.transfers); pageKey = r.pageKey
    } while (pageKey)
  }
  // keep every leg of any tx that moved a B20 token (USDC/WETH legs are needed for cost)
  const txs = new Set(all.filter(t => b20.has(t.rawContract.address?.toLowerCase())).map(t => t.hash))
  const ins = insert()
  for (const t of all) {
    if (!txs.has(t.hash)) continue
    const li = Number(String(t.uniqueId).split(':').pop())
    ins.run(w, t.hash, li, Number(BigInt(t.blockNum)), Math.floor(Date.parse(t.metadata.blockTimestamp) / 1000), t.rawContract.address.toLowerCase(), t.from.toLowerCase(), t.to.toLowerCase(), BigInt(t.rawContract.value).toString(), Number(BigInt(t.rawContract.decimal ?? '0x12')))
  }
}

/** Any RPC: scan Transfer logs of candidate B20 tokens to/from the wallet, then read receipts for the other legs. */
async function syncRpc(w: string, scope: string[], from: bigint, to: bigint, b20: Set<string>) {
  const topicW = pad(w as Hex)
  console.log(`[sync] rpc scan ${scope.length} token(s) ${from}-${to}`)
  const logs = [
    ...await scanLogs(scope, [TRANSFER, null, topicW], from, to),
    ...await scanLogs(scope, [TRANSFER, topicW], from, to),
  ]
  const txs = [...new Set(logs.map(l => l.transactionHash))]; console.log(`[sync] ${logs.length} logs, ${txs.length} txs`)
  const receipts = await Promise.all(txs.map(h => client.getTransactionReceipt({ hash: h })))
  const legs = receipts.flatMap(r => r.logs.filter(l => l.topics[0] === TRANSFER && l.topics.length === 3 && (l.topics[1] === topicW || l.topics[2] === topicW)))
  const ts = await blockTimestamps(legs.map(l => l.blockNumber!))
  const dec = await decimalsOf([...new Set(legs.map(l => l.address.toLowerCase()))], b20)
  const ins = insert()
  for (const l of legs) ins.run(w, l.transactionHash!, l.logIndex!, Number(l.blockNumber), ts.get(l.blockNumber!)!, l.address.toLowerCase(),
    ('0x' + l.topics[1]!.slice(26)).toLowerCase(), ('0x' + l.topics[2]!.slice(26)).toLowerCase(), BigInt(l.data).toString(), dec(l.address.toLowerCase()))
}

const locks = new Map<string, Promise<Cursor>>()
/** Bring the wallet's transfer cache up to head. Append-only; safe to call on every request. */
export function syncWallet(wallet: string, extra: string[] = []): Promise<Cursor> {
  const w = wallet.toLowerCase()
  const key = `wallet:${w}`
  if (locks.has(key)) return locks.get(key)!
  const p = (async () => {
    const ts = await tokens()
    const b20 = new Set(ts.map(t => t.address))
    const head = Number(await client.getBlockNumber())
    let cur = kvGet<Cursor>(key, Infinity)
    if (hasAlchemy) {
      if (cur?.mode !== 'alchemy') { db.prepare('DELETE FROM transfer WHERE wallet = ?').run(w); cur = null }
      await syncAlchemy(w, cur ? cur.to + 1 : 0, b20)
      cur = { from: 0, to: head, mode: 'alchemy', scope: 'all' }
    } else {
      // Without a full-history provider we can only scan tokens we know to look at: current holdings (+extra).
      const held = Object.keys(await balances(w)); console.log('[sync] held', held.length)
      const scope = [...new Set([...held, ...extra.map(e => e.toLowerCase()).filter(e => b20.has(e)), ...(cur?.scope === 'all' ? [] : cur?.scope ?? [])])].sort()
      const known = new Set(cur?.mode === 'rpc' && Array.isArray(cur.scope) ? cur.scope : [])
      const fresh = scope.filter(s => !known.has(s))
      if (fresh.length) await syncRpc(w, fresh, LOGS.floor, BigInt(head), b20)
      const old = scope.filter(s => known.has(s))
      if (old.length && cur && cur.to < head) await syncRpc(w, old, BigInt(cur.to + 1), BigInt(head), b20)
      cur = { from: Number(LOGS.floor), to: head, mode: 'rpc', scope }
    }
    kvSet(key, cur)
    return cur
  })().finally(() => locks.delete(key))
  locks.set(key, p)
  return p
}

export function transfersOf(wallet: string): RawTransfer[] {
  const rows = db.prepare('SELECT * FROM transfer WHERE wallet = ? ORDER BY block, log_index').all(wallet.toLowerCase()) as any[]
  return rows.map(r => ({ txHash: r.tx, logIndex: r.log_index, block: r.block, timestamp: r.ts, token: r.token, from: r.src, to: r.dst, value: BigInt(r.value), decimals: r.decimals }))
}
export const providerLabel = () => hasAlchemy ? 'Alchemy' : new URL(RPC_URL).host
