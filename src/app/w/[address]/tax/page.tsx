'use client'
import { use, useMemo, useState } from 'react'
import { useStatement } from '@/components/useStatement'
import { WalletShell, Loading, LoadError } from '@/components/WalletShell'
import { Badge, Stat, usd, signed, num, tone, date, short } from '@/components/ui'

const KIND: Record<string, string> = { SALE_USDC: 'Sold for USDC', SWAP_OTHER: 'Swapped', BURN: 'Redeemed', TRANSFER_OUT: 'Sent (not a sale)' }
const csvCell = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }

export default function Tax({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params)
  const s = useStatement(address)
  const [year, setYear] = useState<string>('all')
  const [showMoves, setShowMoves] = useState(false)
  const d = s.data
  const lotsById = useMemo(() => new Map((d?.lots ?? []).map((l: any) => [l.id, l])), [d])
  if (s.error) return <WalletShell address={address} data={null}><LoadError address={address} error={s.error} retry={() => s.refetch()} /></WalletShell>
  if (!d) return <WalletShell address={address} data={null}><Loading address={address} /></WalletShell>

  const years = [...new Set(d.disposals.map((x: any) => new Date(x.disposedAt * 1000).getUTCFullYear()))].sort() as number[]
  const rows = d.disposals.filter((x: any) => (year === 'all' || new Date(x.disposedAt * 1000).getUTCFullYear() === Number(year)) && (showMoves || x.taxable))
  const taxable = rows.filter((x: any) => x.taxable)
  const sum = (k: string) => taxable.reduce((a: number, x: any) => a + (x[k] ?? 0), 0)
  const gaps = taxable.filter((x: any) => x.gainUsd == null).length

  function exportCsv() {
    const head = ['asset', 'acquired', 'disposed', 'quantity_shares', 'proceeds_usd', 'cost_usd', 'gain_usd', 'method', 'basis_confidence', 'quantity_raw', 'disposal_kind', 'taxable', 'tx', 'note']
    const lines = rows.map((x: any) => {
      const l: any = x.lotId ? lotsById.get(x.lotId) : null
      const m = d.tokens[x.token]?.multiplier ?? 1
      return [d.tokens[x.token]?.symbol ?? x.token, l ? date(l.acquiredAt) : 'UNMATCHED', date(x.disposedAt), (Number(x.rawAmount) / 1e8 * m).toFixed(8),
        x.proceedsUsd?.toFixed(2) ?? '', x.costUsd?.toFixed(2) ?? '', x.gainUsd?.toFixed(2) ?? '', d.method,
        x.basisConfidence === 'unmatched' ? 'UNMATCHED' : x.basisConfidence === 'assumed' ? 'UNKNOWN' : x.basisConfidence.toUpperCase(),
        x.rawAmount, x.kind, x.taxable, x.txHash, x.note ?? (l?.note ?? '')].map(csvCell).join(',')
    })
    const blob = new Blob([head.join(',') + '\n' + lines.join('\n') + '\n'], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `basis-${address.slice(0, 8)}-${d.method}-${year}.csv`; a.click()
  }

  return (
    <WalletShell address={address} data={d} method={s.method} setMethod={s.setMethod}>
      <div className="flex flex-wrap items-center gap-3">
        <select value={year} onChange={e => setYear(e.target.value)} className="btn-ghost appearance-none py-2 pr-8"><option value="all">All years</option>{years.map(y => <option key={y} value={y}>{y}</option>)}</select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showMoves} onChange={e => setShowMoves(e.target.checked)} /> Also show tokens sent to other wallets</label>
        <button onClick={exportCsv} className="btn ml-auto" disabled={!rows.length}>Download CSV for my accountant</button>
      </div>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="You sold for" value={usd(sum('proceedsUsd'))} />
        <Stat label="You had paid" value={usd(sum('costUsd'))} />
        <Stat label="Realised gain" value={<span className={tone(sum('gainUsd'))}>{signed(sum('gainUsd'))}</span>} sub={`${taxable.length} sale${taxable.length === 1 ? '' : 's'} · ${d.method}`} />
        <Stat label="Sales missing a cost" value={gaps} sub={gaps ? 'shown below, not counted as zero' : 'every sale is complete'} />
      </section>

      {!rows.length ? <p className="card text-[color:var(--muted)]">No sales {year === 'all' ? 'yet' : `in ${year}`}. When you sell, each sale shows up here matched to what you paid.</p> : (
        <div className="overflow-x-auto rounded-[2rem] bg-[color:var(--panel)] p-2">
          <table className="w-full min-w-[960px]">
            <thead><tr>
              <th className="th">Sold</th><th className="th">Stock</th><th className="th">Bought</th><th className="th text-right">Shares</th>
              <th className="th text-right">Sold for</th><th className="th text-right">Paid</th><th className="th text-right">Gain</th><th className="th">Price source</th><th className="th">Type</th>
            </tr></thead>
            <tbody>{rows.map((x: any) => {
              const l: any = x.lotId ? lotsById.get(x.lotId) : null
              const m = d.tokens[x.token]?.multiplier ?? 1
              return (
                <tr key={x.id} className={x.basisConfidence === 'unmatched' ? 'bg-red-400/[.06]' : x.basisConfidence === 'assumed' ? 'bg-amber-400/[.06]' : !x.taxable ? 'text-[color:var(--muted)]' : ''}>
                  <td className="td num whitespace-nowrap">{date(x.disposedAt)}<div className="text-[11px]"><a className="underline text-[color:var(--muted)]" target="_blank" href={`https://basescan.org/tx/${x.txHash}`}>{short(x.txHash)}</a></div></td>
                  <td className="td font-semibold">{d.tokens[x.token]?.symbol}</td>
                  <td className="td num">{l ? date(l.acquiredAt) : <Badge k="unmatched" />}</td>
                  <td className="td num text-right">{num(Number(x.rawAmount) / 1e8 * m)}</td>
                  <td className="td num text-right">{usd(x.proceedsUsd)}</td>
                  <td className="td num text-right">{usd(x.costUsd)}</td>
                  <td className={`td num text-right ${tone(x.gainUsd)}`}>{x.taxable ? signed(x.gainUsd) : 'n/a'}</td>
                  <td className="td"><Badge k={x.basisConfidence} /></td>
                  <td className="td text-xs">{KIND[x.kind] ?? x.kind}{x.note && <div className="max-w-[16rem] text-[11px] text-[color:var(--muted)]">{x.note}</div>}</td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[color:var(--muted)]">
        Not tax advice. Lines marked <Badge k="unmatched" /> or <Badge k="assumed" /> are kept in the CSV so your accountant can see them. Network fees are not deducted.
      </p>
    </WalletShell>
  )
}
