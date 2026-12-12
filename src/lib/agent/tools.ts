import 'server-only'
import { isAddress, getAddress } from 'viem'
import { normalize } from 'viem/ens'
import { statement } from '../data/ledger'
import { listActions } from '../data/actions'
import { l1 } from '../data/rpc'
import type { ToolDef } from './nvidia'
import type { Method } from '../engine/types'

export type Ctx = { overrides: Record<string, Record<string, { costUsd: number }>> }
const r2 = (n: number | null | undefined) => n == null ? null : Math.round(n * 100) / 100
const methodOf = (m: unknown): Method => m === 'LIFO' || m === 'HIFO' ? m : 'FIFO'

async function resolve(q: string): Promise<string> {
  const s = String(q ?? '').trim()
  if (isAddress(s, { strict: false })) return getAddress(s.toLowerCase())
  if (/\.eth$/i.test(s)) {
    const a = await l1.getEnsAddress({ name: normalize(s), coinType: 2147492101n }).catch(() => null) ?? await l1.getEnsAddress({ name: normalize(s) })
    if (a) return a
  }
  throw new Error(`"${s}" is not a 0x address or a resolvable .eth / Basename`)
}

export const TOOLS: ToolDef[] = [
  { type: 'function', function: {
    name: 'get_statement',
    description: 'Holdings statement for a Base wallet: every tokenized-stock position with shares, USD value, price source, cost basis, unrealised P&L, corporate actions and data-quality flags, plus realised totals. Call this for any question about what a wallet owns, is worth, paid, or has gained/lost.',
    parameters: { type: 'object', properties: { address: { type: 'string', description: '0x address, ENS name or Basename' }, method: { type: 'string', enum: ['FIFO', 'LIFO', 'HIFO'], description: 'lot-matching method for realised gains; default FIFO' } }, required: ['address'] } } },
  { type: 'function', function: {
    name: 'get_lots',
    description: 'Every acquisition (tax lot) for a wallet, optionally for one symbol: date, raw amount, shares then and now, USD cost, cost per share then and now, cost source and confidence. Use for "what did I pay", "when did I buy", cost-per-share and split questions.',
    parameters: { type: 'object', properties: { address: { type: 'string' }, symbol: { type: 'string', description: 'e.g. SNDKc; omit for all' } }, required: ['address'] } } },
  { type: 'function', function: {
    name: 'get_realised',
    description: 'Realised gains: every disposal matched to lots under FIFO/LIFO/HIFO, with totals per tax year and lines that lack a known basis. Use for tax, "what did I make on sales", and comparing methods.',
    parameters: { type: 'object', properties: { address: { type: 'string' }, method: { type: 'string', enum: ['FIFO', 'LIFO', 'HIFO'] }, year: { type: 'integer', description: 'tax year filter, e.g. 2026' } }, required: ['address'] } } },
  { type: 'function', function: {
    name: 'list_corporate_actions',
    description: 'Every corporate action (multiplier change) across all tokenized stocks on Base, with date, kind (SPLIT/DIVIDEND/REVERSE_SPLIT/UNKNOWN) and a plain-language explanation. Optionally for one symbol. Needs no wallet.',
    parameters: { type: 'object', properties: { symbol: { type: 'string' } } } } },
]

export async function runTool(name: string, args: any, ctx: Ctx): Promise<unknown> {
  if (name === 'list_corporate_actions') {
    const { actions, totals } = await listActions()
    const sel = args?.symbol ? actions.filter(a => a.symbol.toLowerCase() === String(args.symbol).toLowerCase().replace(/^\$/, '')) : actions
    return { totals, actions: sel.slice(0, 25).map(a => ({ symbol: a.symbol, company: a.name, date: a.effectiveAt ? new Date(a.effectiveAt * 1000).toISOString().slice(0, 10) : null, kind: a.kind === 'PRE_INDEX' ? 'NO_EVENT_FOUND' : a.kind, multiplierBefore: a.before, multiplierAfter: a.after, explanation: a.text, tx: a.tx })) }
  }
  const address = await resolve(args?.address)
  const method = methodOf(args?.method)
  const s = await statement(address, method, ctx.overrides[address.toLowerCase()] ?? {})
  const sym = (t: string) => s.tokens[t]?.symbol ?? s.positions.find((p: any) => p.token === t)?.symbol ?? t

  if (name === 'get_statement') {
    const taxable = s.disposals.filter((d: any) => d.taxable)
    return {
      address, method, history: s.coverage.mode === 'alchemy' ? 'complete' : 'partial (current holdings, recent blocks only)',
      positions: s.positions.map((p: any) => ({
        symbol: p.symbol, company: p.name, shares: r2(p.shares), tokens_raw: Number(p.raw) / 1e8, multiplier: p.multiplier,
        valueUsd: r2(p.value), priceSource: p.price.state, pricePerTokenUsd: r2(p.price.usdPerRaw), pricePerShareUsd: p.price.usdPerRaw == null ? null : r2(p.price.usdPerRaw / p.multiplier),
        costUsd: r2(p.costUsd), unrealisedUsd: r2(p.unrealisedUsd), unrealisedPct: p.costUsd ? r2((p.unrealisedUsd / p.costUsd) * 100) : null,
        corporateActions: p.actions.map((a: any) => ({ kind: a.kind, date: a.effectiveAt ? new Date(a.effectiveAt * 1000).toISOString().slice(0, 10) : null, multiplierBefore: Math.round(a.ratio ? p.multiplier / a.ratio * 1e8 : 1e8) / 1e8, multiplierAfter: p.multiplier, explanation: a.text })),
        lotsWithAssumedCost: p.assumedLots, tokensWithNoVisibleAcquisition: Number(p.untrackedRaw) / 1e8,
        shareCountingTrackerWouldShowUsd: p.naive && Math.abs(p.multiplier - 1) > 0.01 ? r2(p.naive.value) : undefined,
      })),
      totals: {
        valueUsd: r2(s.positions.reduce((a: number, p: any) => a + (p.value ?? 0), 0)),
        unrealisedUsd: r2(s.positions.reduce((a: number, p: any) => a + (p.unrealisedUsd ?? 0), 0)),
        realisedUsd: r2(taxable.reduce((a: number, d: any) => a + (d.gainUsd ?? 0), 0)),
        disposalLinesWithoutBasis: taxable.filter((d: any) => d.gainUsd == null).length,
      },
      links: { holdings: `/w/${address}`, lots: `/w/${address}/lots`, tax: `/w/${address}/tax`, pdf: `/api/wallet/${address}/pdf?method=${method}` },
    }
  }
  if (name === 'get_lots') {
    const want = args?.symbol ? String(args.symbol).toLowerCase().replace(/^\$/, '') : null
    const lots = s.lots.filter((l: any) => !want || sym(l.token).toLowerCase() === want).sort((a: any, b: any) => b.acquiredAt - a.acquiredAt)
    return {
      address, count: lots.length, shown: Math.min(lots.length, 30),
      lots: lots.slice(0, 30).map((l: any) => {
        const raw = Number(l.rawAmount) / 1e8, m = s.tokens[l.token]?.multiplier ?? 1
        return { symbol: sym(l.token), acquired: new Date(l.acquiredAt * 1000).toISOString().slice(0, 10), tokens_raw: raw, sharesThen: r2(raw * l.multAtAcq), sharesNow: r2(raw * m),
          costUsd: r2(l.costUsd), costPerShareThen: l.costUsd == null ? null : r2(l.costUsd / (raw * l.multAtAcq)), costPerShareNow: l.costUsd == null ? null : r2(l.costUsd / (raw * m)),
          source: l.costSource, confidence: l.confidence === 'assumed' ? 'UNKNOWN_BASIS (valued at market; user should confirm)' : l.confidence, remainingTokens: Number(l.rawRemaining) / 1e8, tx: l.txHash }
      }),
      link: `/w/${address}/lots`,
    }
  }
  if (name === 'get_realised') {
    const y = Number.isInteger(args?.year) ? args.year : null
    const ds = s.disposals.filter((d: any) => d.taxable && (!y || new Date(d.disposedAt * 1000).getUTCFullYear() === y))
    const byYear: Record<string, { proceedsUsd: number; costUsd: number; gainUsd: number; lines: number; linesWithoutBasis: number }> = {}
    for (const d of ds) {
      const k = String(new Date(d.disposedAt * 1000).getUTCFullYear())
      const e = byYear[k] ??= { proceedsUsd: 0, costUsd: 0, gainUsd: 0, lines: 0, linesWithoutBasis: 0 }
      e.lines++; e.proceedsUsd += d.proceedsUsd ?? 0; e.costUsd += d.costUsd ?? 0; e.gainUsd += d.gainUsd ?? 0; if (d.gainUsd == null) e.linesWithoutBasis++
    }
    for (const e of Object.values(byYear)) { e.proceedsUsd = r2(e.proceedsUsd)!; e.costUsd = r2(e.costUsd)!; e.gainUsd = r2(e.gainUsd)! }
    return {
      address, method, year: y, byYear,
      lines: ds.slice(-25).map((d: any) => ({ symbol: sym(d.token), disposed: new Date(d.disposedAt * 1000).toISOString().slice(0, 10), kind: d.kind, shares: r2(Number(d.rawAmount) / 1e8 * (s.tokens[d.token]?.multiplier ?? 1)), proceedsUsd: r2(d.proceedsUsd), costUsd: r2(d.costUsd), gainUsd: r2(d.gainUsd), basis: d.basisConfidence === 'unmatched' ? 'UNMATCHED' : d.basisConfidence === 'assumed' ? 'UNKNOWN' : d.basisConfidence })),
      transfersOutNotSales: s.disposals.filter((d: any) => !d.taxable).length,
      csv: `/w/${address}/tax`,
    }
  }
  throw new Error(`unknown tool ${name}`)
}
