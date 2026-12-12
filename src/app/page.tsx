import Link from 'next/link'
import AsciiField from '@/components/AsciiField'
import StatementDoc from '@/components/StatementDoc'
import SplitChart from '@/components/SplitChart'
import { tokens, multipliers } from '@/lib/data/registry'
import examples from '../../data/examples.json'

export const revalidate = 600
const DEMO = examples[0].address

export default async function Landing() {
  let stats = { tokens: 498, withAction: 18, withFeed: 13 }
  try {
    const [ts, m] = await Promise.all([tokens(), multipliers()])
    stats = { tokens: ts.length, withAction: Object.values(m).filter(x => Math.abs(x - 1) > 1e-12).length, withFeed: ts.filter(t => t.navFeed).length }
  } catch {}

  return (
    <div>
      {/* Hero */}
      <section className="relative grid items-center gap-14 py-14 lg:min-h-[calc(100vh-6rem)] lg:grid-cols-[1fr_1fr] lg:py-0">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]"><AsciiField /></div>
        <div className="enter relative">
          <span className="pill !bg-[color:var(--panel)]">Statements for tokenized stocks on Base</span>
          <h1 className="mt-6 text-5xl leading-[1.02] sm:text-[4.2rem]">The statement your on-chain stocks <span className="serif text-[1.08em] text-[color:var(--accent)]">never came with.</span></h1>
          <p className="mt-6 max-w-md text-lg text-[color:var(--muted)]">Paste a wallet. Get a brokerage-style statement: holdings, cost basis, P&amp;L, splits and tax lots. Correct even after a stock split.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/ask" className="btn press px-6 py-3 text-base">Get your statement</Link>
            <Link href={`/w/${DEMO}`} className="btn-ghost press border rule px-6 py-3 text-base">See a sample statement</Link>
          </div>
          <div className="num mt-6 text-xs text-[color:var(--muted)]">Covers all {stats.tokens} stocks · free · no sign-up · PDF and CSV</div>
        </div>
        <div className="enter enter-2 relative"><StatementDoc /></div>
      </section>

      {/* Inside */}
      <section id="how" className="scroll-mt-20 py-24">
        <h2 className="max-w-2xl text-4xl sm:text-5xl">What’s in every <span className="serif text-[1.1em]">statement</span></h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Holdings', 'Every stock you hold, its value today, and your profit or loss.'],
            ['Corporate actions', 'Splits and stock dividends, explained, with cost per share adjusted.'],
            ['Tax lots', 'Each purchase with what you paid. Choose FIFO, LIFO or HIFO.'],
            ['Realised gains', 'Every sale matched to its purchase, totalled by tax year.'],
          ].map(([t, d], i) => (
            <div key={t} className="card lift">
              <span className="dotmatrix text-2xl text-[color:var(--accent)]">0{i + 1}</span>
              <div className="mt-8 text-lg font-semibold tracking-tight">{t}</div>
              <p className="mt-1.5 text-sm text-[color:var(--muted)]">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Edge */}
      <section className="grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr]">
        <SplitChart />
        <div>
          <div className="dotmatrix text-2xl text-[color:var(--accent)]">SPLIT-PROOF</div>
          <h2 className="mt-4 text-4xl sm:text-5xl">Why other tools get it <span className="serif text-[1.1em]">wrong</span></h2>
          <p className="mt-5 text-lg text-[color:var(--muted)]">When a tokenized stock splits, your tokens stay the same but count as more shares. Trackers multiply the new share count by the token price and show profit that isn’t there.</p>
          <p className="mt-4 text-lg text-[color:var(--muted)]">This SanDisk wallet: trackers show <span className="num whitespace-nowrap text-[color:var(--bad)]">+$46,443</span>. Its Basis statement shows <span className="num whitespace-nowrap font-semibold text-[color:var(--ink)]">−$2,492</span>.</p>
        </div>
      </section>

      {/* Formats */}
      <section className="py-16">
        <h2 className="text-4xl sm:text-5xl">Your statement, <span className="serif text-[1.1em]">three</span> ways</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ['On the web', 'Live statement with tabs for holdings, lots and tax.', `/w/${DEMO}`, 'Open sample'],
            ['As a PDF', 'Two-page statement to keep, print or send to your accountant.', `/w/${DEMO}`, 'Download from any statement'],
            ['In a chat', 'Ask for it in plain English. The agent fetches it and explains it.', '/ask', 'Ask for yours'],
          ].map(([t, d, href, cta]) => (
            <Link key={t} href={href} className="card lift group flex min-h-[200px] flex-col">
              <div className="text-xl font-semibold tracking-tight">{t}</div>
              <p className="mt-2 flex-1 text-[color:var(--muted)]">{d}</p>
              <span className="mt-5 text-sm font-semibold text-[color:var(--accent)]">{cta} <span className="inline-block transition group-hover:translate-x-1">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Close */}
      <section className="mb-16 mt-8 flex flex-wrap items-center justify-between gap-6 rounded-[2.5rem] bg-[color:var(--accent)] px-8 py-12 text-white sm:px-12">
        <div>
          <h2 className="text-4xl sm:text-5xl">Get your <span className="serif text-[1.1em]">statement.</span></h2>
          <p className="mt-2 text-white/80">Paste a wallet address. About ten seconds.</p>
        </div>
        <Link href="/ask" className="press rounded-full bg-white px-7 py-3.5 font-semibold text-black">Get your statement</Link>
      </section>
    </div>
  )
}
