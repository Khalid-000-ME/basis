// ASCII bar chart: tokens stay flat, shares jump at the split.
const ROWS = [
  { when: 'Nov 11', tokens: 10.17, shares: 10.17, note: 'bought' },
  { when: 'Nov 20', tokens: 10.17, shares: 81.33, note: 'split 1 → 8' },
  { when: 'Today', tokens: 10.17, shares: 81.33, note: '$688 per token' },
]
const bar = (v: number, max: number, w: number) => '█'.repeat(Math.max(1, Math.round((v / max) * w)))

export default function SplitChart() {
  return (
    <div className="num overflow-x-auto rounded-[2rem] bg-[var(--sunk)] p-6 text-[12px] leading-[1.9] sm:p-8 sm:text-[13px]">
      <div className="mb-4 flex gap-6 text-[11px] text-[color:var(--muted)]"><span><span className="text-[color:var(--ink)]">█</span> tokens you hold</span><span><span className="text-[color:var(--accent)]">█</span> shares they count as</span></div>
      {ROWS.map(r => (
        <div key={r.when} className="mb-4 last:mb-0">
          <div className="flex justify-between text-[color:var(--muted)]"><span>{r.when}</span><span>{r.note}</span></div>
          <div className="whitespace-pre text-[color:var(--ink)]">{bar(r.tokens, 81.33, 40).padEnd(42, '·')} {r.tokens.toFixed(2)}</div>
          <div className="whitespace-pre text-[color:var(--accent)]">{bar(r.shares, 81.33, 40).padEnd(42, '·')} {r.shares.toFixed(2)}</div>
        </div>
      ))}
    </div>
  )
}
