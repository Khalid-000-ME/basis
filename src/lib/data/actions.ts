import 'server-only'
import fs from 'node:fs'
import path from 'node:path'
import { db, kvGet, kvSet } from './db'
import { client, scanLogs, LOGS } from './rpc'
import { tokens, multipliers } from './registry'
import { explain } from '../engine/actions'
import type { ActionKind } from '../engine/types'

/** ERC-8056 multiplier-update event as observed on B20 tokens: data = (oldWad, newWad, effectiveAt). */
export const MULT_TOPIC = '0x2205df4534432b2f60654a3fdb48737ffdaf3e9edb1a498bd985bc026b15b055' as const

type Row = { token: string; block: number; tx: string; mult_before: string; mult_after: string; effective_at: number }

function seed() {
  const f = path.join(process.cwd(), 'data', 'actions.seed.json')
  if (!fs.existsSync(f)) return
  const stamp = String(fs.statSync(f).mtimeMs)
  if (kvGet<string>('actions:seed', Infinity) === stamp) return
  const s = JSON.parse(fs.readFileSync(f, 'utf8'))
  const ins = db.prepare('INSERT OR IGNORE INTO corporate_action VALUES (?, ?, ?, ?, ?, ?)')
  for (const e of s.events) ins.run(e.token, e.block, e.tx, e.multBeforeWad, e.multAfterWad, e.effectiveAt)
  const cur = kvGet<{ from: number; to: number }>('actions:cursor', Infinity)
  kvSet('actions:cursor', { from: Math.min(s.scannedFrom, cur?.from ?? s.scannedFrom), to: Math.max(s.scannedTo, cur?.to ?? s.scannedTo) })
  kvSet('actions:seed', stamp)
}

let running: Promise<void> | null = null
/**
 * Incremental scan for multiplier changes. A token whose multiplier is still exactly 1 has never had an
 * action, so only tokens with multiplier ≠ 1 are scanned — 17 tokens, not 498. Append-only.
 */
export function refreshActions(): Promise<void> {
  return running ??= (async () => {
    seed()
    const cur = kvGet<{ from: number; to: number }>('actions:cursor', Infinity)
    const head = await client.getBlockNumber()
    const mult = await multipliers()
    const changed = Object.entries(mult).filter(([, m]) => Math.abs(m - 1) > 1e-12).map(([a]) => a)
    const ins = db.prepare('INSERT OR IGNORE INTO corporate_action VALUES (?, ?, ?, ?, ?, ?)')
    const store = (logs: Awaited<ReturnType<typeof scanLogs>>) => { for (const l of logs) {
      const w = l.data.slice(2).match(/.{64}/g)!.map(x => BigInt('0x' + x))
      ins.run(l.address.toLowerCase(), Number(BigInt(l.blockNumber)), l.transactionHash, w[0].toString(), w[1].toString(), Number(w[2] ?? 0n))
    } }
    const from = BigInt(cur ? cur.to + 1 : Number(LOGS.floor))
    if (from <= head) store(await scanLogs(changed, [MULT_TOPIC], from, head))
    // backfill older history when an archive RPC is configured
    let lo = BigInt(cur?.from ?? Number(from))
    if (LOGS.floor < lo) { try { store(await scanLogs(changed, [MULT_TOPIC], LOGS.floor, lo - 1n)); lo = LOGS.floor } catch { /* provider can't serve it */ } }
    kvSet('actions:cursor', { from: Number(lo), to: Number(head) })
  })().finally(() => { running = null })
}

export type ActionView = {
  token: string; symbol: string; name: string; icon?: string; block: number | null; tx: string | null; effectiveAt: number | null
  before: number | null; after: number; kind: ActionKind | 'PRE_INDEX'; ratio: number | null; text: string
}

export async function listActions(): Promise<{ actions: ActionView[]; cursor: { from: number; to: number } | null; totals: { tokens: number; withAction: number; withFeed: number } }> {
  seed()
  const [ts, mult] = await Promise.all([tokens(), multipliers()])
  const tm = new Map(ts.map(t => [t.address, t]))
  const rows = db.prepare('SELECT * FROM corporate_action ORDER BY block DESC').all() as Row[]
  const seen = new Set(rows.map(r => r.token))
  const actions: ActionView[] = rows.map(r => {
    const t = tm.get(r.token)!, b = Number(BigInt(r.mult_before)) / 1e18, a = Number(BigInt(r.mult_after)) / 1e18
    const e = explain(t?.symbol ?? r.token, b, a)
    return { token: r.token, symbol: t?.symbol ?? '?', name: t?.name ?? '', icon: t?.icon, block: r.block, tx: r.tx, effectiveAt: r.effective_at || null, before: b, after: a, kind: e.kind, ratio: e.ratio, text: e.text }
  })
  const cursor = kvGet<{ from: number; to: number }>('actions:cursor', Infinity)
  for (const [addr, m] of Object.entries(mult)) {
    if (Math.abs(m - 1) < 1e-12 || seen.has(addr)) continue
    const t = tm.get(addr)!
    const guess = explain(t.symbol, 1, m)
    actions.push({ token: addr, symbol: t.symbol, name: t.name, icon: t.icon, block: null, tx: null, effectiveAt: null, before: null, after: m, kind: 'PRE_INDEX', ratio: null,
      text: `Multiplier is now ${m}, but we found no multiplier-change event for it in blocks ${cursor?.from.toLocaleString() ?? '?'}–${cursor?.to.toLocaleString() ?? '?'} (it may have been set another way, e.g. at deployment), so we cannot date it or see the prior value. If it moved from 1, this ${guess.kind === 'UNKNOWN' ? 'is not classifiable from the multiplier alone' : `would look like a ${guess.kind.toLowerCase().replace('_', ' ')}`}. Your token count did not change.` })
  }
  return { actions, cursor, totals: { tokens: ts.length, withAction: Object.values(mult).filter(m => Math.abs(m - 1) > 1e-12).length, withFeed: ts.filter(t => t.navFeed).length } }
}

/** Multiplier in force at time `ts` for `token`, reconstructed from indexed events. */
export function multiplierTimeline(token: string, current: number) {
  const rows = (db.prepare('SELECT mult_before, mult_after, effective_at, block FROM corporate_action WHERE token = ? ORDER BY block ASC').all(token) as Row[])
  return (ts: number) => {
    if (!rows.length) return current
    for (const r of rows) if (ts < (r.effective_at || 0)) return Number(BigInt(r.mult_before)) / 1e18
    return Number(BigInt(rows[rows.length - 1].mult_after)) / 1e18
  }
}
export const actionsFor = (token: string) => db.prepare('SELECT * FROM corporate_action WHERE token = ? ORDER BY block ASC').all(token) as Row[]
