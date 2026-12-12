import Link from 'next/link'
import { tokens, multipliers } from '@/lib/data/registry'
import examples from '../../data/examples.json'

export const revalidate = 600

const DEMO = examples[0].address

function Section({ id, eyebrow, title, sub, children }: { id: string; eyebrow: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex lg:min-h-[78vh] scroll-mt-16 flex-col justify-center gap-10 border-t rule py-20">
      <div className="max-w-3xl space-y-3">
        <div className="eyebrow">{eyebrow}</div>
        <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{title}</h2>
        {sub && <p className="text-lg text-[color:var(--muted)]">{sub}</p>}
      </div>
      {children}
    </section>
  )
}

export default async function Landing() {
  let stats = { tokens: 498, withAction: 18, withFeed: 13 }
  try {
    const [ts, m] = await Promise.all([tokens(), multipliers()])
    stats = { tokens: ts.length, withAction: Object.values(m).filter(x => Math.abs(x - 1) > 1e-12).length, withFeed: ts.filter(t => t.navFeed).length }
  } catch {}

  return (
    <div>
      {/* 1 · Hero */}
      <section className="grid min-h-[calc(100vh-9rem)] items-center gap-12 pb-16 lg:grid-cols-[1.05fr_1fr]" data-enter>
        <div className="enter space-y-6">
          <div className="eyebrow">Cost basis for tokenized stocks on Base</div>
          <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
            The brokerage statement your on-chain stocks never came with.
          </h1>
          <p className="max-w-xl text-lg text-[color:var(--muted)]">
            {stats.tokens} B20 stocks trade on Base. When SanDisk split 1→8, every share-counting tracker told holders they were up 700%.
            Basis reads the same wallet and shows the truth: what you paid, what it’s worth, what you realised, and what the company did.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/ask" className="btn press px-5 py-3 text-base">Ask for your statement</Link>
            <Link href={`/w/${DEMO}`} className="btn-ghost press px-5 py-3 text-base">Open the SanDisk demo</Link>
          </div>
          <p className="text-xs text-[color:var(--muted)]">Read-only. No wallet connection, no sign-up. Not tax advice.</p>
        </div>

        <div className="enter enter-2 frame">
          <div className="flex items-center gap-2 border-b rule px-4 py-2.5 text-xs text-[color:var(--muted)]">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--rule)]" /><span className="h-2.5 w-2.5 rounded-full bg-[color:var(--rule)]" /><span className="h-2.5 w-2.5 rounded-full bg-[color:var(--rule)]" />
            <span className="num ml-2 truncate">basis / w / 0xf530…fa275</span>
          </div>
          <div className="space-y-4 p-5">
            <div className="flex items-baseline justify-between">
              <div><div className="eyebrow">SNDKc · SanDisk</div><div className="num mt-1 text-sm">10.1668 raw tokens · 81.33 shares</div></div>
              <span className="rounded-sm bg-[color:var(--accent)]/10 px-2 py-0.5 text-[11px] font-semibold text-[color:var(--accent)]">SPLIT 1→8</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-sm border rule p-3"><div className="eyebrow">Paid (USDC)</div><div className="num mt-1 text-xl font-semibold">$9,483.14</div><div className="num text-xs text-[color:var(--muted)]">$932.76 → $116.59 / share</div></div>
              <div className="rounded-sm border rule p-3"><div className="eyebrow">Unrealised</div><div className="num mt-1 text-xl font-semibold text-[color:var(--bad)]">−$2,480</div><div className="num text-xs text-[color:var(--muted)]">priced per raw token</div></div>
            </div>
            <div className="rounded-sm border border-dashed border-[color:var(--bad)]/40 bg-[color:var(--bad)]/5 p-3 text-sm">
              <span className="font-semibold">A share-counting tracker shows ≈ $56,000.</span>{' '}
              <span className="text-[color:var(--muted)]">It multiplied the new share count by the per-token price.</span>
            </div>
            <div className="num border-t rule pt-3 text-xs text-[color:var(--muted)]">Lot 1 · bought 2026-11-11 · FIFO · source: USDC swap · confidence high</div>
          </div>
        </div>
      </section>

      {/* 2 · Problem */}
      <Section id="problem" eyebrow="The problem" title="A split is not a profit, but every wallet tracker thinks it is."
        sub="B20 tokens never change your balance in a corporate action. The issuer changes a multiplier instead: one raw token now equals eight shares. Read the share count and the price feed separately and you invent money.">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card lift">
            <div className="eyebrow mb-3">Share-counting tracker</div>
            <div className="num space-y-1 text-sm"><div>Bought 1 SNDK share @ $720.00</div><div>Now 8 shares × $724.43</div>
              <div className="pt-2 text-3xl font-semibold text-[color:var(--bad)]">+$5,075 (+705%)</div></div>
            <p className="mt-3 text-sm text-[color:var(--muted)]">Reads the 1→8 share count, then prices all eight at the per-token NAV.</p>
          </div>
          <div className="card lift border-[color:var(--ink)]">
            <div className="eyebrow mb-3">Basis</div>
            <div className="num space-y-1 text-sm"><div>Bought 1.00000000 raw token for $720.00</div><div>Still 1.00000000 raw × $724.43</div>
              <div className="pt-2 text-3xl font-semibold text-[color:var(--accent)]">+$4.43 (+0.6%)</div></div>
            <p className="mt-3 text-sm text-[color:var(--muted)]">Lots live in raw units. Shares are a view: 8 now, cost per share $90 instead of $720.</p>
          </div>
        </div>
      </Section>

      {/* 3 · How */}
      <Section id="how" eyebrow="How it works" title="Four steps from a wallet address to a statement."
        sub="Everything is read straight from Base. No custodian, no CSV upload, no API keys from you.">
        <ol className="grid gap-5 md:grid-cols-4">
          {[
            ['Read the transfers', 'Every B20 movement in the wallet, with all legs of each transaction, via Alchemy on Base.'],
            ['Price what was paid', 'USDC swaps are exact. Other swaps and mints are priced from the market, with a confidence label.'],
            ['Apply corporate actions', 'Multiplier-change events become notices: split, reverse split, stock dividend, or “unclear”.'],
            ['Match lots', 'FIFO, LIFO or HIFO on raw units. Realised gains by tax year, CSV and PDF export.'],
          ].map(([t, d], i) => (
            <li key={t} className="card lift space-y-2">
              <div className="num text-sm text-[color:var(--accent)]">0{i + 1}</div>
              <div className="font-semibold">{t}</div>
              <p className="text-sm text-[color:var(--muted)]">{d}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* 4 · Honesty */}
      <Section id="honest" eyebrow="What it refuses to guess" title="Basis labels what it doesn’t know instead of hiding it."
        sub="A statement you can’t trust is worse than none. Every number carries where it came from.">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            ['UNKNOWN basis', 'Tokens that arrived by plain transfer have no price. You can type one in; it stays marked as yours.'],
            ['UNMATCHED', 'Sold more than we saw you buy? The gap is shown, never quietly set to zero cost.'],
            ['NO EVENT', 'A multiplier with no change event on-chain is flagged, not explained away.'],
            ['Confidence', 'High for USDC swaps, medium for other swaps, assumed where market price filled the gap.'],
          ].map(([t, d]) => (
            <div key={t} className="card lift space-y-2"><span className="num rounded-sm border rule px-2 py-0.5 text-[11px] font-semibold">{t}</span><p className="text-sm text-[color:var(--muted)]">{d}</p></div>
          ))}
        </div>
      </Section>

      {/* 5 · Agent */}
      <Section id="agent" eyebrow="Ask, don’t click" title="An agent that fetches your statement and hands you the PDF."
        sub="Nemotron on NVIDIA NIM calls Basis’s ledger as tools. It explains, Basis computes, so the model never makes up a figure.">
        <div className="frame max-w-3xl space-y-3 p-5 text-sm">
          <div className="ml-auto w-fit max-w-[80%] rounded-md bg-[color:var(--ink)] px-3 py-2 text-white">What’s my P&amp;L on 0xf530…fa275, and why does my tracker say I’m rich?</div>
          <div className="num text-xs text-[color:var(--muted)]">✓ fetched statement · ✓ read corporate actions</div>
          <div className="max-w-[85%] rounded-md border rule bg-white px-3 py-2">
            You paid <b>$9,483.14</b> for 10.1668 SNDKc. SanDisk’s multiplier went 1→8 on 2026-11-20, so you now count 81.33 shares at $116.59 each.
            You’re down about <b>$2,480</b>. Your tracker priced all 81 shares at the per-token price. <span className="underline">Download the PDF statement</span>.
          </div>
        </div>
        <Link href="/ask" className="btn press w-fit px-5 py-3 text-base">Ask for your statement</Link>
      </Section>

      {/* 6 · Coverage */}
      <Section id="coverage" eyebrow="Coverage today" title="Every tokenized stock on Base, tracked from day one.">
        <div className="grid grid-cols-1 divide-y rule border-y rule sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="py-8 text-center"><div className="num text-6xl font-semibold">{stats.tokens}</div><div className="mt-2 text-[color:var(--muted)]">B20 stocks in the Coinbase registry</div></div>
          <Link href="/actions" className="group py-8 text-center"><div className="num text-6xl font-semibold text-[color:var(--accent)]">{stats.withAction}</div><div className="mt-2 text-[color:var(--muted)] draw">have had a corporate action →</div></Link>
          <div className="py-8 text-center"><div className="num text-6xl font-semibold">{stats.withFeed}</div><div className="mt-2 text-[color:var(--muted)]">priced by a Chainlink NAV feed</div></div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/ask" className="btn press px-5 py-3 text-base">Ask for your statement</Link>
          <Link href="/actions" className="btn-ghost press px-5 py-3 text-base">See all corporate actions</Link>
          <Link href={`/w/${examples[1].address}`} className="btn-ghost press px-5 py-3 text-base">Open an active trader’s wallet</Link>
        </div>
      </Section>
    </div>
  )
}
