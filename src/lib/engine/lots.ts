import type { Lot, Disposal, Method, Movement, Confidence } from './types'

const byAcqAsc = (a: Lot, b: Lot) => a.acquiredAt - b.acquiredAt || a.acquiredBlock - b.acquiredBlock || a.id.localeCompare(b.id)
const costPerRaw = (l: Lot) => l.costUsd == null ? -Infinity : l.costUsd / Number(l.rawAmount)

/** Order in which lots are consumed. HIFO: highest cost per raw first (unknown-cost lots last). */
export function orderLots(lots: Lot[], method: Method): Lot[] {
  const open = lots.filter(l => l.rawRemaining > 0n)
  if (method === 'FIFO') return open.sort(byAcqAsc)
  if (method === 'LIFO') return open.sort((a, b) => -byAcqAsc(a, b))
  return open.sort((a, b) => costPerRaw(b) - costPerRaw(a) || byAcqAsc(a, b))
}

/** PRD §3.4. Mutates lot.rawRemaining. Cost apportioned pro-rata on RAW — never on shares. */
export function dispose(lots: Lot[], m: Movement, method: Method): Disposal[] {
  const taxable = m.source !== 'TRANSFER_OUT'
  const out: Disposal[] = []
  let left = m.raw
  for (const lot of orderLots(lots.filter(l => l.token === m.token), method)) {
    if (left === 0n) break
    const take = left < lot.rawRemaining ? left : lot.rawRemaining
    const costPortion = lot.costUsd == null ? null : lot.costUsd * Number(take) / Number(lot.rawAmount)
    const proceedsPortion = m.usd == null ? null : m.usd * Number(take) / Number(m.raw)
    out.push({
      id: `${m.id}#${out.length}`, token: m.token, lotId: lot.id, disposedAt: m.timestamp, txHash: m.txHash, rawAmount: take,
      costUsd: costPortion, proceedsUsd: proceedsPortion,
      gainUsd: taxable && costPortion != null && proceedsPortion != null ? proceedsPortion - costPortion : null,
      kind: m.source as Disposal['kind'], proceedsConfidence: m.confidence, basisConfidence: lot.confidence, taxable, note: m.note,
    })
    lot.rawRemaining -= take; left -= take
  }
  if (left > 0n) out.push({
    id: `${m.id}#${out.length}`, token: m.token, lotId: null, disposedAt: m.timestamp, txHash: m.txHash, rawAmount: left,
    costUsd: null, proceedsUsd: m.usd == null ? null : m.usd * Number(left) / Number(m.raw), gainUsd: null,
    kind: m.source as Disposal['kind'], proceedsConfidence: m.confidence, basisConfidence: 'unmatched', taxable,
    note: 'UNMATCHED — disposed more than the acquisitions we can see (history before the indexed range?)',
  })
  return out
}

export type Override = { costUsd: number }

/**
 * Replay movements in chain order into lots + disposals. Pure: same input → same output.
 * Overrides replace the cost of a lot (keyed by lot id) and mark it confidence 'user'.
 */
export function buildLedger(movements: Movement[], method: Method, overrides: Record<string, Override> = {}) {
  const lots: Lot[] = []
  const disposals: Disposal[] = []
  const ordered = [...movements].sort((a, b) => a.block - b.block || a.id.localeCompare(b.id, undefined, { numeric: true }))
  for (const m of ordered) {
    if (m.direction === 'in') {
      const o = overrides[m.id]
      lots.push({
        id: m.id, token: m.token, acquiredAt: m.timestamp, acquiredBlock: m.block, txHash: m.txHash,
        rawAmount: m.raw, rawRemaining: m.raw,
        costUsd: o ? o.costUsd : m.usd, costSource: o ? 'OVERRIDE' : (m.source as Lot['costSource']),
        confidence: o ? 'user' : m.confidence as Confidence, multAtAcq: m.multiplier, note: m.note,
      })
    } else disposals.push(...dispose(lots, m, method))
  }
  return { lots, disposals }
}
