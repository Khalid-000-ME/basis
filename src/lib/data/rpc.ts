import 'server-only'
import { createPublicClient, http, type Hex } from 'viem'
import { base, mainnet } from 'viem/chains'

// Alchemy (free tier) does the wallet work: alchemy_getAssetTransfers + ordinary calls. Its free eth_getLogs
// is capped at 10 blocks, so log SCANS go to a separate provider (publicnode: 50k blocks, 10 addresses, ≥55M).
// Pre-55M corporate actions ship in data/actions.seed.json (backfilled once via Tenderly's archive gateway).
const ALCHEMY_URL = process.env.ALCHEMY_BASE_MAINNET_URL || (process.env.ALCHEMY_API_KEY ? `https://base-mainnet.g.alchemy.com/v2/${process.env.ALCHEMY_API_KEY}` : '')
export const hasAlchemy = !!ALCHEMY_URL
export const RPC_URL = process.env.BASE_RPC_URL || ALCHEMY_URL || 'https://base-rpc.publicnode.com'
const LOGS_URL = process.env.LOGS_RPC_URL || 'https://base-rpc.publicnode.com'
export const LOGS = {
  range: BigInt(process.env.LOGS_MAX_RANGE || 50_000),
  addresses: Number(process.env.LOGS_MAX_ADDRESSES || 10),
  floor: BigInt(process.env.LOGS_FROM_BLOCK || 55_000_000),
}

export const client = createPublicClient({ chain: base, transport: http(RPC_URL, { retryCount: 4, retryDelay: 800, batch: { batchSize: 50 } }), batch: { multicall: { batchSize: 4096 } } })
const logsClient = createPublicClient({ chain: base, transport: http(LOGS_URL, { retryCount: 4, retryDelay: 800 }) })
export const l1 = createPublicClient({ chain: mainnet, transport: http(process.env.ETH_RPC_URL || 'https://ethereum-rpc.publicnode.com') })

export type RpcLog = { address: Hex; topics: Hex[]; data: Hex; blockNumber: Hex; transactionHash: Hex; logIndex: Hex }

/** Raw eth_getLogs (viem's getLogs drops bare topic filters). Chunks by range and address count. */
export async function scanLogs(addresses: string[], topics: (Hex | Hex[] | null)[], from: bigint, to: bigint, concurrency = 6): Promise<RpcLog[]> {
  const jobs: [string[], bigint, bigint][] = []
  for (let i = 0; i < addresses.length; i += LOGS.addresses)
    for (let f = from; f <= to; f += LOGS.range) jobs.push([addresses.slice(i, i + LOGS.addresses), f, f + LOGS.range - 1n > to ? to : f + LOGS.range - 1n])
  const out: RpcLog[] = []
  let next = 0
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (next < jobs.length) {
      const [a, f, t] = jobs[next++]
      out.push(...await getLogsSplit(a, topics, f, t))
    }
  }))
  return out
}
async function getLogsSplit(address: string[], topics: (Hex | Hex[] | null)[], f: bigint, t: bigint): Promise<RpcLog[]> {
  try {
    return await logsClient.request({ method: 'eth_getLogs', params: [{ address: address as Hex[], topics, fromBlock: `0x${f.toString(16)}`, toBlock: `0x${t.toString(16)}` }] } as any) as RpcLog[]
  } catch (e: any) {
    const msg = String(e?.details || e?.message)
    if (t - f > 2000n && /range|too many|limit|10000|exceed/i.test(msg) && !/archive/i.test(msg)) {
      const mid = (f + t) / 2n
      return [...await getLogsSplit(address, topics, f, mid), ...await getLogsSplit(address, topics, mid + 1n, t)]
    }
    throw e
  }
}

const tsCache = new Map<bigint, number>()
export async function blockTimestamps(blocks: bigint[]): Promise<Map<bigint, number>> {
  const need = [...new Set(blocks)].filter(b => !tsCache.has(b))
  await Promise.all(need.map(async b => tsCache.set(b, Number((await client.getBlock({ blockNumber: b })).timestamp))))
  return new Map(blocks.map(b => [b, tsCache.get(b)!]))
}
