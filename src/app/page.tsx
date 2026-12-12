import Link from 'next/link'
import AddressForm from '@/components/AddressForm'
import Chat from '@/components/Chat'
import { tokens, multipliers } from '@/lib/data/registry'
import examples from '../../data/examples.json'

export const revalidate = 600

export default async function Home() {
  let stats: { tokens: number; withAction: number; withFeed: number } | null = null
  try {
    const [ts, m] = await Promise.all([tokens(), multipliers()])
    stats = { tokens: ts.length, withAction: Object.values(m).filter(x => Math.abs(x - 1) > 1e-12).length, withFeed: ts.filter(t => t.navFeed).length }
  } catch {}
  return (
    <div className="space-y-12">
      <section className="space-y-5 pt-4">
        <div className="max-w-3xl space-y-3">
          <div className="eyebrow">The statement your self-custodied stocks don’t come with</div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Ask for your statement.</h1>
          <p className="text-lg text-[color:var(--muted)]">
            What you paid, what it’s worth, what you realised, and what the company did underneath you. Nemotron does the talking;
            Basis’s ledger does the maths, storing every lot in raw token units, so a split can’t show up as profit.
          </p>
        </div>
        <Chat />
        <details className="text-sm text-[color:var(--muted)]">
          <summary className="cursor-pointer hover:text-[color:var(--ink)]">Or open a statement directly</summary>
          <div className="mt-3"><AddressForm examples={examples} /></div>
        </details>
      </section>

      {stats && (
        <section className="grid grid-cols-3 divide-x rule border-y rule py-6 text-center">
          <div><div className="num text-4xl font-semibold sm:text-5xl">{stats.tokens}</div><div className="mt-1 text-sm text-[color:var(--muted)]">tokenized stocks on Base</div></div>
          <Link href="/actions" className="group"><div className="num text-4xl font-semibold text-[color:var(--accent)] sm:text-5xl">{stats.withAction}</div><div className="mt-1 text-sm text-[color:var(--muted)] group-hover:underline">have had a corporate action →</div></Link>
          <div><div className="num text-4xl font-semibold sm:text-5xl">{stats.withFeed}</div><div className="mt-1 text-sm text-[color:var(--muted)]">have a price feed</div></div>
        </section>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        <div className="card">
          <div className="eyebrow mb-3">A share-counting tracker</div>
          <div className="num space-y-1 text-sm">
            <div>Bought 1 SNDK share @ $720.00</div>
            <div>Now holds 8 shares × $724.43</div>
            <div className="pt-2 text-2xl font-semibold text-[color:var(--bad)]">+$5,075.45 (+705%)</div>
          </div>
          <p className="mt-3 text-xs text-[color:var(--muted)]">It read <code>balanceOfUI()</code> after SanDisk’s 1→8 multiplier change and priced 8 shares at the per-token NAV.</p>
        </div>
        <div className="card border-[color:var(--ink)]">
          <div className="eyebrow mb-3">Basis</div>
          <div className="num space-y-1 text-sm">
            <div>Bought 1.00000000 raw token for $720.00</div>
            <div>Still holds 1.00000000 raw × $724.43</div>
            <div className="pt-2 text-2xl font-semibold text-[color:var(--accent)]">+$4.43 (+0.6%)</div>
          </div>
          <p className="mt-3 text-xs text-[color:var(--muted)]">Raw balances never change in a corporate action. Shares are a view: 8 now, cost per share $90.00 instead of $720.00.</p>
        </div>
      </section>
    </div>
  )
}
