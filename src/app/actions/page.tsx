import { listActions, refreshActions } from '@/lib/data/actions'
import { Badge } from '@/components/ui'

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
        <span className="pill">Public record · no wallet needed</span>
        <h1 className="text-5xl">Corporate actions <span className="serif text-[1.1em]">on Base</span></h1>
        <p className="text-lg text-[color:var(--muted)]">
          {totals.tokens} tokenized stocks. <b className="text-[color:var(--ink)]">{totals.withAction} have had a corporate action</b>, read live from each token’s
          on-chain <code>uiMultiplier()</code>. In every case the holder’s token count stayed the same and only the number of shares each token represents changed.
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
                ratio ×{a.ratio?.toPrecision(10)} · block {a.block?.toLocaleString()} · <a className="underline" target="_blank" href={`https://basescan.org/tx/${a.tx}`}>tx {a.tx?.slice(0, 10)}…</a>
                {a.effectiveAt && a.block ? ' · announced on-chain, effective ' + new Date(a.effectiveAt * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' UTC' : ''}
              </p>
            </div>
          </article>
        ))}
      </section>

      {pre.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Adjusted, but no change event found</h2>
          <p className="max-w-3xl text-sm text-[color:var(--muted)]">
            These tokens’ multipliers are not 1 today, but no multiplier-change event appears for them in blocks {cursor?.from.toLocaleString()}–{cursor?.to.toLocaleString()}. The value may have been set another way.
            We show the current value and do not guess a date, a prior value or a cause.
          </p>
          <div className="card overflow-x-auto p-0">
            <table className="w-full">
              <thead><tr><th className="th">Token</th><th className="th">Company</th><th className="th text-right">Multiplier now</th><th className="th">Note</th></tr></thead>
              <tbody>{pre.map(a => (
                <tr key={a.token}><td className="td font-semibold">{a.symbol}</td><td className="td">{a.name}</td><td className="td num text-right">{a.after.toPrecision(9)}</td>
                  <td className="td text-xs text-[color:var(--muted)]">{a.after > 1.1 ? <><Badge k="UNKNOWN" /> large adjustment; cause not verified, so not labelled a split or a dividend</> : 'consistent with reinvested distributions'}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}

      <p className="text-xs text-[color:var(--muted)]">
        Classification is a heuristic: a clean integer ratio ≥ 2 is a split, a small increase under 10% is a reinvested distribution, and everything else, including a 3:2 (×1.5), is labelled UNKNOWN rather than guessed.
        Indexed blocks {cursor?.from.toLocaleString()}–{cursor?.to.toLocaleString()}.
      </p>
    </div>
  )
}
