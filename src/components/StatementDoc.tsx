// A rendered page of a Basis statement: the product itself, shown as a document.
const Row = ({ a, b, c, d, cls = '' }: { a: string; b: string; c: string; d: string; cls?: string }) => (
  <div className={`grid grid-cols-[1.3fr_1fr_1fr_1fr] gap-2 border-t border-black/5 py-1.5 ${cls}`}><span>{a}</span><span className="text-right">{b}</span><span className="text-right">{c}</span><span className="text-right">{d}</span></div>
)
export default function StatementDoc({ tilt = true }: { tilt?: boolean }) {
  return (
    <div className={`relative ${tilt ? 'lg:[transform:perspective(1800px)_rotateY(-7deg)_rotateX(3deg)]' : ''}`}>
      <div className="absolute -right-3 top-3 h-full w-full rounded-2xl border border-black/5 bg-white/70" />
      <div className="relative rounded-2xl border border-black/10 bg-white p-7 text-[11.5px] text-[color:var(--ink)] shadow-[0_40px_90px_-40px_rgba(0,0,0,.4)]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2"><svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2456f5" /><rect x="6" y="14" width="12" height="2.4" rx="1.2" fill="#fff" /></svg><span className="text-sm font-semibold tracking-tight">basis</span></div>
          <div className="text-right"><div className="text-[13px] font-semibold">Account statement</div><div className="num text-black/50">0xf530…fa275 · FIFO · 12 Dec 2026</div></div>
        </div>
        <div className="mt-6 grid grid-cols-4 gap-2">
          {[['Value', '$6,990.88', ''], ['Cost', '$9,483.14', ''], ['Unrealised', '−$2,492.26', 'text-[color:var(--bad)]'], ['Realised', '$0.00', '']].map(([k, v, c]) => (
            <div key={k} className="rounded-lg bg-[color:var(--sunk)] p-2.5"><div className="text-[9.5px] uppercase tracking-wider text-black/50">{k}</div><div className={`num mt-0.5 text-[13px] font-medium ${c}`}>{v}</div></div>
          ))}
        </div>
        <div className="mt-5 text-[10px] font-semibold uppercase tracking-wider text-black/50">Holdings</div>
        <div className="num mt-1">
          <Row a="Position" b="Shares" c="Cost" d="P&L" cls="border-t-0 text-black/45" />
          <Row a="SNDKc SanDisk" b="81.33" c="$9,483.14" d="−$2,492.26" cls="[&>span:last-child]:text-[color:var(--bad)]" />
        </div>
        <div className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-black/50">Corporate actions</div>
        <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-[color:var(--accent)]/25 bg-[color:var(--accent)]/[.06] p-2.5">
          <span className="rounded-full bg-[color:var(--accent)] px-2 py-0.5 text-[9.5px] font-semibold text-white">SPLIT 1→8</span>
          <span>20 Nov 2026 · tokens unchanged · cost per share $932.76 → $116.59</span>
        </div>
        <div className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-black/50">Lots</div>
        <div className="num mt-1">
          <Row a="2026-11-11 · USDC" b="10.1668 raw" c="$9,483.14" d="HIGH" cls="[&>span:last-child]:text-[color:var(--good)]" />
        </div>
        <div className="mt-4 rounded-lg bg-red-500/[.06] p-2.5 text-black/60">A share-counting tracker would show <span className="num text-[color:var(--bad)] line-through">+$46,443</span> for this wallet.</div>
        <div className="mt-5 flex justify-between border-t border-black/5 pt-3 text-[9.5px] text-black/40"><span>Prices: Chainlink NAV, DEX pools on Base</span><span>Page 1 of 2</span></div>
      </div>
    </div>
  )
}
