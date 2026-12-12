'use client'
import type { ReactNode } from 'react'

export const usd = (n: number | null | undefined, d = 2) => n == null || !Number.isFinite(n) ? '—' : (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const signed = (n: number | null | undefined) => n == null ? '—' : (n >= 0 ? '+' : '') + usd(n).replace('−', '−')
export const num = (n: number | null | undefined, d = 4) => n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: Math.min(d, 2) })
export const rawFmt = (raw: string | bigint) => { const s = BigInt(raw).toString().padStart(9, '0'); return `${s.slice(0, -8)}.${s.slice(-8)}` }
export const date = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10)
export const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`
export const tone = (n: number | null | undefined) => n == null ? '' : n > 0 ? 'text-[color:var(--good)]' : n < 0 ? 'text-[color:var(--bad)]' : ''

const BADGE: Record<string, string> = {
  FEED: 'bg-emerald-400/10 text-emerald-700 border-emerald-400/30', POOL: 'bg-sky-500/10 text-sky-700 border-sky-400/30', NO_PRICE: 'bg-black/5 text-zinc-600 border-black/15',
  high: 'bg-emerald-400/10 text-emerald-700 border-emerald-400/30', medium: 'bg-sky-500/10 text-sky-700 border-sky-400/30',
  assumed: 'bg-amber-400/10 text-amber-700 border-amber-400/30', user: 'bg-sky-500/10 text-sky-700 border-sky-400/30', unmatched: 'bg-red-400/10 text-red-700 border-red-400/30',
  SPLIT: 'bg-[color:var(--accent)] text-white border-[color:var(--accent)]', REVERSE_SPLIT: 'bg-[color:var(--accent)] text-white border-[color:var(--accent)]',
  DIVIDEND: 'bg-emerald-400/10 text-emerald-700 border-emerald-400/30', UNKNOWN: 'bg-amber-400/10 text-amber-700 border-amber-400/30', PRE_INDEX: 'bg-black/5 text-zinc-600 border-black/15',
}
const LABEL: Record<string, string> = { NO_PRICE: 'NO PRICE', assumed: 'UNKNOWN BASIS', unmatched: 'UNMATCHED', user: 'YOUR ENTRY', high: 'HIGH', medium: 'MEDIUM', PRE_INDEX: 'NO EVENT', REVERSE_SPLIT: 'REVERSE SPLIT' }
export function Badge({ k, title }: { k: string; title?: string }) {
  return <span title={title} className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium tracking-wide ${BADGE[k] ?? BADGE.NO_PRICE}`}>{LABEL[k] ?? k}</span>
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return <div className="rounded-3xl bg-[color:var(--panel)] p-5"><div className="eyebrow">{label}</div><div className="num mt-3 text-[28px] font-medium leading-none">{value}</div>{sub && <div className="mt-2 text-xs text-[color:var(--muted)]">{sub}</div>}</div>
}
