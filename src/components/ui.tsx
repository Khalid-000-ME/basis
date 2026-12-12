'use client'
import type { ReactNode } from 'react'

export const usd = (n: number | null | undefined, d = 2) => n == null || !Number.isFinite(n) ? '—' : (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const signed = (n: number | null | undefined) => n == null ? '—' : (n >= 0 ? '+' : '') + usd(n).replace('−', '−')
export const num = (n: number | null | undefined, d = 4) => n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: Math.min(d, 2) })
export const rawFmt = (raw: string | bigint) => { const s = BigInt(raw).toString().padStart(9, '0'); return `${s.slice(0, -8)}.${s.slice(-8)}` }
export const date = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10)
export const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`
export const tone = (n: number | null | undefined) => n == null ? '' : n > 0 ? 'text-[color:var(--accent)]' : n < 0 ? 'text-[color:var(--bad)]' : ''

const BADGE: Record<string, string> = {
  FEED: 'bg-emerald-50 text-emerald-800 border-emerald-300', POOL: 'bg-sky-50 text-sky-800 border-sky-300', NO_PRICE: 'bg-stone-100 text-stone-600 border-stone-300',
  high: 'bg-emerald-50 text-emerald-800 border-emerald-300', medium: 'bg-sky-50 text-sky-800 border-sky-300',
  assumed: 'bg-amber-50 text-amber-900 border-amber-400', user: 'bg-violet-50 text-violet-800 border-violet-300', unmatched: 'bg-red-50 text-red-800 border-red-300',
  SPLIT: 'bg-[color:var(--ink)] text-white border-[color:var(--ink)]', REVERSE_SPLIT: 'bg-[color:var(--ink)] text-white border-[color:var(--ink)]',
  DIVIDEND: 'bg-emerald-50 text-emerald-800 border-emerald-300', UNKNOWN: 'bg-amber-50 text-amber-900 border-amber-400', PRE_INDEX: 'bg-stone-100 text-stone-600 border-stone-300',
}
const LABEL: Record<string, string> = { NO_PRICE: 'NO PRICE', assumed: 'UNKNOWN BASIS', unmatched: 'UNMATCHED', user: 'YOUR ENTRY', high: 'HIGH', medium: 'MEDIUM', PRE_INDEX: 'NO EVENT', REVERSE_SPLIT: 'REVERSE SPLIT' }
export function Badge({ k, title }: { k: string; title?: string }) {
  return <span title={title} className={`inline-block whitespace-nowrap rounded border px-1.5 py-px font-mono text-[10px] font-semibold tracking-wider ${BADGE[k] ?? BADGE.NO_PRICE}`}>{LABEL[k] ?? k}</span>
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return <div><div className="eyebrow">{label}</div><div className="num mt-1 text-2xl font-semibold">{value}</div>{sub && <div className="mt-0.5 text-xs text-[color:var(--muted)]">{sub}</div>}</div>
}
