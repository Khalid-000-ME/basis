'use client'
import { use, useState } from 'react'
import { useStatement } from '@/components/useStatement'
import { WalletShell, Loading, LoadError } from '@/components/WalletShell'
import { Badge, usd, num, date, rawFmt, short } from '@/components/ui'

const SRC: Record<string, string> = { SWAP_USDC: 'Bought with USDC', SWAP_OTHER: 'Swapped for another asset', MINT: 'Minted by issuer', TRANSFER_IN: 'Sent to you', OVERRIDE: 'Your entry' }

function OverrideCell({ lot, value, onSet }: { lot: any; value?: number; onSet: (v: number | null) => void }) {
  const [v, setV] = useState(value != null ? String(value) : '')
  return (
    <form className="flex items-center gap-1" onSubmit={e => { e.preventDefault(); const n = Number(v); if (v.trim() && Number.isFinite(n) && n >= 0) onSet(n) }}>
      <span className="whitespace-nowrap text-xs text-[color:var(--muted)]">I paid $</span>
      <input value={v} onChange={e => setV(e.target.value)} inputMode="decimal" placeholder="0.00" className="num w-28 rounded-full bg-[var(--sunk)] px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[color:var(--accent)]" />
      <button className="btn py-1.5 text-xs">Save</button>
      {value != null && <button type="button" className="text-xs underline" onClick={() => { setV(''); onSet(null) }}>clear</button>}
    </form>
  )
}

export default function Lots({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params)
  const s = useStatement(address)
  const d = s.data
  if (s.error) return <WalletShell address={address} data={null}><LoadError address={address} error={s.error} retry={() => s.refetch()} /></WalletShell>
  if (!d) return <WalletShell address={address} data={null}><Loading address={address} /></WalletShell>
  const needs = (l: any) => l.confidence === 'assumed' || l.costUsd == null
  const lots = [...d.lots].sort((a: any, b: any) => Number(needs(b)) - Number(needs(a)) || b.acquiredAt - a.acquiredAt)
  const todo = lots.filter(needs).length
  return (
    <WalletShell address={address} data={d} method={s.method} setMethod={s.setMethod}>
      <p className="max-w-2xl text-sm text-[color:var(--muted)]">Each row is one purchase and what you paid for it. Splits change the shares column, never what you paid.</p>
      {todo > 0 ? (
        <div className="rounded-3xl bg-amber-400/15 px-5 py-4 text-sm"><b>{todo} purchase{todo === 1 ? '' : 's'} need{todo === 1 ? 's' : ''} your price.</b> These tokens were sent to you, so we can’t see what you paid. We estimate with that day’s market price until you type the real amount below. Your statement updates straight away.</div>
      ) : lots.length > 0 && <div className="w-fit rounded-full bg-emerald-400/15 px-4 py-2 text-sm text-emerald-800">Every purchase has a known price.</div>}
      {!lots.length && <p className="card text-[color:var(--muted)]">No purchases found for this wallet.</p>}
      {lots.length > 0 && (
        <div className="overflow-x-auto rounded-[2rem] bg-[color:var(--panel)] p-2">
          <table className="w-full min-w-[1050px]">
            <thead><tr>
              <th className="th">Bought</th><th className="th">Stock</th><th className="th text-right">Tokens</th><th className="th text-right">Shares then → now</th>
              <th className="th text-right">You paid</th><th className="th text-right">Per share then → now</th><th className="th">Price source</th><th className="th text-right">Still held</th>
            </tr></thead>
            <tbody>{lots.map((l: any) => {
              const tm = d.tokens[l.token] ?? { symbol: '?', multiplier: 1 }
              const raw = Number(l.rawAmount) / 1e8, thenSh = raw * l.multAtAcq, nowSh = raw * tm.multiplier
              const changed = Math.abs(l.multAtAcq - tm.multiplier) > 1e-12
              const unknown = l.confidence === 'assumed'
              return (
                <tr key={l.id} className={unknown ? 'bg-amber-400/[.06]' : l.confidence === 'user' ? 'bg-sky-500/[.06]' : ''}>
                  <td className="td num whitespace-nowrap">{date(l.acquiredAt)}<div className="text-[11px]"><a className="underline text-[color:var(--muted)]" target="_blank" href={`https://basescan.org/tx/${l.txHash}`}>{short(l.txHash)}</a></div></td>
                  <td className="td font-semibold">{tm.symbol}</td>
                  <td className="td num text-right">{rawFmt(l.rawAmount)}</td>
                  <td className="td num text-right">{num(thenSh)}{changed && <> → <b>{num(nowSh)}</b></>}</td>
                  <td className="td num text-right">{usd(l.costUsd)}</td>
                  <td className="td num text-right">{l.costUsd == null ? '—' : <>{usd(l.costUsd / thenSh)}{changed && <> → <b>{usd(l.costUsd / nowSh)}</b></>}</>}</td>
                  <td className="td text-xs">
                    <Badge k={l.confidence} /> <span className="text-[color:var(--muted)]">{SRC[l.costSource] ?? l.costSource}</span>
                    {l.note && !unknown && l.confidence !== 'user' && <div className="mt-1 max-w-xs text-[11px] text-[color:var(--muted)]">{l.note}</div>}
                    {(unknown || l.confidence === 'user') && <div className="mt-2"><OverrideCell lot={l} value={s.overrides[l.id]?.costUsd} onSet={v => s.setOverride(l.id, v)} /></div>}
                  </td>
                  <td className="td num text-right">{rawFmt(l.rawRemaining)}</td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[color:var(--muted)]">Prices you enter stay in this browser. Basis doesn’t store anything about you.</p>
    </WalletShell>
  )
}
