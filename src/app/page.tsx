import Link from 'next/link'
import TypedStatement from '@/components/TypedStatement'
import AsciiField from '@/components/AsciiField'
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
      <section className="relative grid items-center gap-12 py-14 lg:min-h-[calc(100vh-6rem)] lg:grid-cols-[1fr_1.05fr] lg:py-0">
        <div className="pointer-events-none absolute inset-y-0 left-1/2 -z-0 w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)]"><AsciiField /></div>
        <div className="enter relative">
          <div className="num text-xs text-[color:var(--muted)]">{stats.tokens} tokenized stocks on Base · <Link href="/actions" className="text-sky-600 hover:underline">{stats.withAction} have split or paid out</Link></div>
          <h1 className="mt-6 text-5xl leading-[1.02] sm:text-7xl">Your stock split.<br /><span className="serif text-[1.08em] text-[color:var(--accent)]">Not your profit.</span></h1>
          <p className="mt-6 max-w-md text-lg text-[color:var(--muted)]">Basis reads your wallet and writes the statement your broker would have: what you paid, what it’s worth, what you really made.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/ask" className="btn press px-6 py-3 text-base">Ask for your statement</Link>
            <Link href={`/w/${DEMO}`} className="btn-ghost press px-6 py-3 text-base">Open a real wallet</Link>
          </div>
        </div>
        <div className="enter enter-2 relative"><TypedStatement /></div>
      </section>

      {/* Why */}
      <section id="how" className="scroll-mt-20 grid items-center gap-12 py-24 lg:grid-cols-[1.05fr_1fr]">
        <SplitChart />
        <div>
          <div className="dotmatrix text-2xl text-[color:var(--accent)]">1 TOKEN = 8 SHARES</div>
          <h2 className="mt-4 text-4xl sm:text-5xl">The tokens never <span className="serif text-[1.1em]">moved.</span></h2>
          <p className="mt-5 text-lg text-[color:var(--muted)]">When SanDisk split, this wallet kept its 10.17 tokens. They just started counting as 81 shares, and the price stayed per token.</p>
          <p className="mt-4 text-lg text-[color:var(--muted)]">A tracker multiplies 81 shares by the token price and shows <span className="num whitespace-nowrap text-red-700">+$46,443</span>. Basis keeps every purchase in tokens and shows <span className="num whitespace-nowrap font-semibold text-[color:var(--ink)]">−$2,492</span>.</p>
        </div>
      </section>

      {/* What you get */}
      <section className="py-16">
        <h2 className="text-4xl sm:text-5xl">One wallet, <span className="serif text-[1.1em]">three</span> answers</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ['01', 'What am I up?', 'Every stock you hold with cost, value and profit, split-proof.', `/w/${DEMO}`, 'Open statement'],
            ['02', 'What do I owe tax on?', 'Each sale matched to its purchase, by year. CSV and PDF.', `/w/${examples[1].address}/tax`, 'Open tax report'],
            ['03', 'Can I just ask?', '“Did I make money on SanDisk?” The agent answers with the numbers.', '/ask', 'Start a chat'],
          ].map(([n, t, d, href, cta]) => (
            <Link key={n} href={href} className="card lift group flex min-h-[240px] flex-col border-0">
              <span className="dotmatrix text-3xl text-[color:var(--accent)]">{n}</span>
              <div className="mt-auto text-xl font-semibold tracking-tight">{t}</div>
              <p className="mt-2 text-[color:var(--muted)]">{d}</p>
              <span className="mt-5 text-sm font-semibold">{cta} <span className="inline-block transition group-hover:translate-x-1">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      {/* Close */}
      <section className="mb-16 mt-8 flex flex-wrap items-center justify-between gap-6 rounded-[2.5rem] bg-[color:var(--accent)] px-8 py-12 text-white sm:px-12">
        <div>
          <h2 className="text-4xl sm:text-5xl">See your <span className="serif text-[1.1em]">real</span> P&amp;L.</h2>
          <p className="mt-2 text-white/80">Paste a wallet. No sign-up, no connection, about ten seconds.</p>
        </div>
        <Link href="/ask" className="press rounded-full bg-white px-7 py-3.5 font-semibold text-black">Ask for your statement</Link>
      </section>
    </div>
  )
}
