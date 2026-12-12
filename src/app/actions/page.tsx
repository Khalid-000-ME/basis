import { listActions, refreshActions } from '@/lib/data/actions'
import { Badge } from '@/components/ui'

export const maxDuration = 60

export const revalidate = 300

const d = (ts: number) => new Date(ts * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export default async function Actions() {
  await refreshActions().catch(() => {})
  const { actions, cursor, totals } = await listActions()
  const dated = actions.filter(a => a.kind !== 'PRE_INDEX').sort((a, b) => (b.effectiveAt ?? 0) - (a.effectiveAt ?? 0))
  const pre = actions.filter(a => a.kind === 'PRE_INDEX').sort((a, b) => b.after - a.after)
  return (
    <div className="space-y-10">
      <header className="max-w-3xl space-y-3">
        <span className="pill">Splits and dividends</span>
        <h1 className="text-5xl">Corporate actions <span className="serif text-[1.1em]">on Base</span></h1>
        <p className="text-lg text-[color:var(--muted)]">
          <b className="text-[color:var(--ink)]">{totals.withAction} of {totals.tokens} stocks</b> have split or paid a stock dividend. If you held one, your tokens didn’t change; each token just counts as more shares. Your statement adjusts for this automatically.
        </p>
      </header>

      <section className="space-y-4">
        {dated.map(a => (
          <article key={a.token + a.block} id={a.symbol} className="card lift grid gap-4 border-0 sm:grid-cols-[200px_1fr]">
            <div className="space-y-2">
              <div className="flex items-center gap-2">{a.icon && <img src={a.icon} alt="" className="h-10 w-10 rounded-full bg-white" />}<span className="text-lg font-semibold">{a.symbol}</span></div>
              <div className="text-sm text-[color:var(--muted)]">{a.name}</div>
              <div className="num text-sm">{a.effectiveAt ? d(a.effectiveAt) : '—'}</div>
              <Badge k={a.kind} />
            </div>
            <div className="space-y-2">
              <p className="text-[15px] leading-relaxed">{a.text}</p>
              <p className="num text-xs text-[color:var(--muted)]">
                ×{a.ratio?.toPrecision(6)} · <a className="underline" target="_blank" href={`https://basescan.org/tx/${a.tx}`}>view on Basescan ↗</a>
              </p>
            </div>
          </article>
        ))}
      </section>

      {pre.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Adjusted at an unknown date</h2>
          <p className="max-w-3xl text-sm text-[color:var(--muted)]">
            Each token of these stocks counts as more than one share today, but we couldn’t find when that changed. Your statement still uses the current number.
          </p>
          <div className="card overflow-x-auto p-0">
            <table className="w-full">
              <thead><tr><th className="th">Token</th><th className="th">Company</th><th className="th text-right">Shares per token</th><th className="th">Note</th></tr></thead>
              <tbody>{pre.map(a => (
                <tr key={a.token}><td className="td font-semibold">{a.symbol}</td><td className="td">{a.name}</td><td className="td num text-right">{a.after.toPrecision(9)}</td>
                  <td className="td text-xs text-[color:var(--muted)]">{a.after > 1.1 ? <><Badge k="UNKNOWN" /> large change, cause not confirmed</> : 'looks like reinvested dividends'}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      <details className="text-sm text-[color:var(--muted)]">
        <summary className="cursor-pointer select-none hover:text-[color:var(--ink)]">How are these labelled?</summary>
        <p className="mt-2 max-w-2xl">A whole-number jump of 2× or more is a split. A small rise under 10% is a reinvested dividend. Anything else is marked UNKNOWN instead of guessed.</p>
      </details>
    </div>
  )
}
