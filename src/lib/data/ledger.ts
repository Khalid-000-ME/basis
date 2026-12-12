import 'server-only'
import { syncWallet, transfersOf, providerLabel } from './wallet'
import { tokens, multipliers, feedPrices, balances } from './registry'
import { poolSpots, priceAt } from './prices'
import { refreshActions, multiplierTimeline, actionsFor } from './actions'
import { attribute } from '../engine/attribution'
import { buildLedger, type Override } from '../engine/lots'
import { pickPrice, usdValue, shares, naiveTrackerValue, type Price } from '../engine/valuation'
import { explain } from '../engine/actions'
import type { Method, Movement } from '../engine/types'
import { cached } from './db'

const big = (_: string, v: unknown) => typeof v === 'bigint' ? v.toString() : v
export const toJSON = (x: unknown) => JSON.parse(JSON.stringify(x, big))

/** Full statement for a wallet. Movements are cached by transfer count; the lot engine re-runs per request (it's pure and fast). */
export async function statement(wallet: string, method: Method, overrides: Record<string, Override>, extra: string[] = []) {
  const w = wallet.toLowerCase()
  const t0 = Date.now(), lap = (m: string) => console.log(`[stmt ${w.slice(0, 8)}] ${m} +${Date.now() - t0}ms`)
  await Promise.race([refreshActions().catch(e => console.error('[actions]', e?.shortMessage ?? e)), new Promise(r => setTimeout(r, 20_000))]); lap('actions')
  const cursor = await syncWallet(w, extra); lap(`sync ${cursor.mode}`)
  const [ts, mult, feeds, bal] = await Promise.all([tokens(), multipliers(), feedPrices(), balances(w)])
  const tm = new Map(ts.map(t => [t.address, t]))
  const transfers = transfersOf(w); lap(`${transfers.length} transfers`)
  const movements: Movement[] = await cached(`moves:v2:${w}:${transfers.length}:${transfers.at(-1)?.txHash ?? ''}`, 7 * 86400_000, async () => {
    const tl = new Map<string, (t: number) => number>()
    const multAt = (tok: string, t: number) => (tl.get(tok) ?? tl.set(tok, multiplierTimeline(tok, mult[tok] ?? 1)).get(tok)!)(t)
    return toJSON(await attribute(w, transfers, a => tm.has(a), priceAt, multAt))
  }).then((ms: any[]) => ms.map(m => ({ ...m, raw: BigInt(m.raw) })))

  lap(`${movements.length} movements priced`)
  const { lots, disposals } = buildLedger(movements, method, overrides)
  const held = new Set([...Object.keys(bal), ...lots.filter(l => l.rawRemaining > 0n).map(l => l.token)])
  const spots = await poolSpots([...held])

  const positions = [...held].map(tok => {
    const t = tm.get(tok), m = mult[tok] ?? 1
    const raw = BigInt(bal[tok] ?? '0')
    const price: Price = pickPrice(feeds[tok] ?? null, spots[tok] ?? null)
    const open = lots.filter(l => l.token === tok && l.rawRemaining > 0n)
    const lotRaw = open.reduce((s, l) => s + l.rawRemaining, 0n)
    const knownCost = open.filter(l => l.costUsd != null)
    const costRaw = knownCost.reduce((s, l) => s + l.rawRemaining, 0n)
    const cost = knownCost.reduce((s, l) => s + l.costUsd! * Number(l.rawRemaining) / Number(l.rawAmount), 0)
    const value = price.usdPerRaw == null ? null : usdValue(raw, price.usdPerRaw)
    const valueOfCosted = price.usdPerRaw == null ? null : usdValue(costRaw, price.usdPerRaw)
    const acts = actionsFor(tok).map(a => ({ block: a.block, tx: a.tx, effectiveAt: a.effective_at, ...explain(t?.symbol ?? '', Number(BigInt(a.mult_before)) / 1e18, Number(BigInt(a.mult_after)) / 1e18) }))
    return {
      token: tok, symbol: t?.symbol ?? tok.slice(0, 8), name: t?.name ?? '', icon: t?.icon, multiplier: m,
      raw: raw.toString(), shares: shares(raw, m), price, value,
      costUsd: knownCost.length ? cost : null, costedRaw: costRaw.toString(),
      unrealisedUsd: valueOfCosted != null && knownCost.length ? valueOfCosted - cost : null,
      untrackedRaw: (raw > lotRaw ? raw - lotRaw : 0n).toString(),  // held but no visible acquisition
      overTrackedRaw: (lotRaw > raw ? lotRaw - raw : 0n).toString(), // lots we think exist but balance says otherwise
      assumedLots: open.filter(l => l.confidence === 'assumed').length,
      hasAction: Math.abs(m - 1) > 1e-12, actions: acts,
      naive: price.usdPerRaw != null && Math.abs(m - 1) > 1e-12 ? { value: naiveTrackerValue(raw, m, price.usdPerRaw) } : null,
    }
  }).sort((a, b) => (b.value ?? -1) - (a.value ?? -1))

  const tokMeta = Object.fromEntries([...new Set([...lots.map(l => l.token), ...disposals.map(d => d.token)])].map(a => [a, { symbol: tm.get(a)?.symbol ?? a.slice(0, 8), multiplier: mult[a] ?? 1 }]))
  return toJSON({
    wallet: w, method, coverage: { ...cursor, provider: providerLabel() },
    positions, lots, disposals, tokens: tokMeta, generatedAt: Math.floor(Date.now() / 1000),
  })
}
