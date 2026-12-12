'use client'
import { useEffect, useState } from 'react'

type L = { t: string; c?: string }
const LINES: L[] = [
  { t: 'BASIS STATEMENT        0xf530…fa275', c: 'text-[color:var(--ink)]' },
  { t: '──────────────────────────────────────', c: 'text-black/20' },
  { t: '2026-11-11  BUY    10.1668 SNDKc  $9,483.14' },
  { t: '2026-11-20  SPLIT  1 → 8   tokens unchanged', c: 'text-sky-600' },
  { t: '                   shares 10.17 → 81.33', c: 'text-black/50' },
  { t: '──────────────────────────────────────', c: 'text-black/20' },
  { t: 'VALUE   10.1668 × $687.62     $6,990.88' },
  { t: 'COST                          $9,483.14' },
  { t: 'P&L                          −$2,492.26', c: 'text-red-700' },
  { t: '                                      ' },
  { t: 'tracker says  81.33 × $687.62  +$46,443  ✗', c: 'text-black/35 line-through decoration-red-500/60' },
]

export default function TypedStatement() {
  const [n, setN] = useState(0)
  const total = LINES.reduce((a, l) => a + l.t.length, 0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(total); return }
    let i = 0, id: ReturnType<typeof setTimeout>
    const tick = () => { i += 3; setN(i); id = setTimeout(tick, i > total + 160 ? 0 : 16); if (i > total + 160) { i = 0 } }
    id = setTimeout(tick, 400)
    return () => clearTimeout(id)
  }, [total])
  let left = n
  return (
    <div className="relative overflow-hidden rounded-[2rem] border rule bg-[color:var(--panel)] p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,.35)] sm:p-8">
      <div className="mb-5 flex items-center justify-between">
        <span className="dotmatrix text-lg text-[color:var(--accent)]">LEDGER</span>
        <span className="num text-[11px] text-[color:var(--muted)]">raw units · FIFO</span>
      </div>
      <pre className="num min-h-[300px] overflow-x-auto text-[12.5px] leading-[1.75] text-black/85 sm:text-[13.5px]">
        {LINES.map((l, i) => {
          const show = Math.max(0, Math.min(l.t.length, left)); left -= l.t.length
          const typing = show > 0 && show < l.t.length
          return <div key={i} className={show ? l.c : undefined}>{l.t.slice(0, show) || ' '}{typing && <span className="ml-px inline-block h-[1em] w-[0.55em] translate-y-[2px] bg-[color:var(--accent)]" />}</div>
        })}
      </pre>
    </div>
  )
}
