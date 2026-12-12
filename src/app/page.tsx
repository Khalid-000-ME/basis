import Link from 'next/link'
import AsciiBackdrop from '@/components/AsciiBackdrop'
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
    <div className="relative">
      <div className="stage" aria-hidden><AsciiBackdrop /></div>

      {/* Hero */}
      <section className="relative z-10 grid items-center gap-12 pt-10 lg:grid-cols-[1fr_440px] lg:pt-16">
        <div>
          <Link href="/actions" className="enter inline-flex items-center gap-2 rounded-full bg-[color:var(--panel)] px-4 py-1.5 text-xs font-medium text-[color:var(--muted)] hover:text-[color:var(--ink)]">
            <span className="live">{stats.withAction} corporate actions on Base</span><span>→</span>
          </Link>
          <h1 className="enter mt-6 text-5xl font-semibold leading-[1.02] sm:text-6xl">
            Your stock split.<br /><span className="serif text-[1.08em] text-[color:var(--accent)]">Not your profit.</span>
          </h1>
          <p className="enter enter-2 mt-6 max-w-md text-lg text-[color:var(--muted)]">Real cost basis and P&amp;L for tokenized stocks on Base.</p>
          <div className="enter enter-2 mt-8 flex flex-wrap gap-3">
            <Link href="/ask" className="btn press px-6 py-3 text-base">Ask for your statement</Link>
            <Link href={`/w/${DEMO}`} className="btn-ghost press px-6 py-3 text-base">See a real wallet</Link>
          </div>
        </div>

        {/* Product */}
        <div className="enter enter-3 space-y-4 rounded-[2.5rem] border rule bg-[#111214] p-4">
          <div className="relative overflow-hidden rounded-[2rem] bg-[color:var(--accent)] p-6 text-white">
            <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full border-[36px] border-white/10" />
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-black/80 px-3 py-1.5 text-sm font-semibold">SNDKc · SanDisk</span>
              <span className="num text-sm font-medium">SPLIT 1→8</span>
            </div>
            <div className="mt-8 text-sm text-white/75">Unrealised P&amp;L</div>
            <div className="num text-[2.6rem] font-medium tracking-[-0.06em]">−$2,492<span className="text-2xl text-white/70">.26</span></div>
            <div className="mt-6 flex justify-between text-sm">
              <div><div className="text-white/70">Paid</div><div className="font-semibold">$9,483.14</div></div>
              <div><div className="text-white/70">Shares</div><div className="font-semibold">81.33</div></div>
              <div><div className="text-white/70">Tracker says</div><div className="font-semibold line-through decoration-2">+$46,443</div></div>
            </div>
          </div>
          <div className="flex justify-around rounded-[2rem] bg-[color:var(--panel)] py-4 text-xs text-[color:var(--muted)]">
            {[['↗', 'Holdings', true], ['≡', 'Lots', false], ['%', 'Tax', false], ['↓', 'PDF', false]].map(([i, t, on]) => (
              <div key={t as string} className="flex flex-col items-center gap-2"><span className={`icon-btn ${on ? 'on' : ''}`}>{i}</span><span className={on ? 'text-[color:var(--ink)]' : ''}>{t}</span></div>
            ))}
          </div>
          <div className="sheet space-y-3">
            <div className="flex items-baseline justify-between"><span className="text-base font-medium tracking-tight">Lots</span><span className="text-xs font-semibold underline">FIFO</span></div>
            {[['↗', 'Bought 10.1668 SNDKc', '2026-11-11 · USDC swap', '$9,483', true], ['×8', 'Split 1 → 8', '2026-11-20 · cost per share ÷ 8', '$116.59', false]].map(([i, t, d, v, on]) => (
              <div key={t as string} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                <span className={`grid h-10 w-10 place-items-center rounded-full text-sm font-bold ${on ? 'bg-[color:var(--accent)] text-white' : 'bg-[#0b0b0d] text-white'}`}>{i}</span>
                <div className="flex-1"><div className="text-sm font-semibold">{t}</div><div className="text-xs text-black/50">{d}</div></div>
                <div className="num font-medium">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Story */}
      <section id="how" className="scroll-mt-20 py-24">
        <span className="pill">A real wallet on Base</span>
        <h2 className="mt-5 max-w-2xl text-4xl sm:text-5xl">What happened to <span className="serif text-[1.1em]">one</span> SanDisk buyer</h2>
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            ['Nov 11', 'Bought', 'Paid $9,483 for 10.17 SanDisk tokens. One token was one share.', '10.17 tokens = 10.17 shares'],
            ['Nov 20', 'SanDisk split 1 → 8', 'The wallet still has 10.17 tokens. Each token now counts as 8 shares.', '10.17 tokens = 81.33 shares'],
            ['Today', 'Price', 'One token trades at about $688. That price is per token, not per share.', '10.17 × $688 = $6,991'],
          ].map(([when, title, body, math], i) => (
            <div key={when} className="card lift flex flex-col border-0">
              <div className="flex items-center gap-3"><span className="num grid h-9 w-9 place-items-center rounded-full bg-[color:var(--accent)] text-sm text-white">{i + 1}</span><span className="num text-sm text-[color:var(--muted)]">{when}</span></div>
              <div className="mt-6 text-xl font-semibold tracking-tight">{title}</div>
              <p className="mt-2 flex-1 text-[color:var(--muted)]">{body}</p>
              <div className="num mt-6 rounded-2xl bg-[#0f1013] px-4 py-3 text-sm">{math}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-[2rem] bg-red-400/10 p-7">
            <div className="text-sm text-red-300">A normal portfolio tracker</div>
            <div className="num mt-3 text-4xl">+$46,443 profit</div>
            <p className="mt-3 text-[color:var(--muted)]">It multiplies 81 shares by the per-token price. The money doesn’t exist.</p>
          </div>
          <div className="relative overflow-hidden rounded-[2rem] bg-[color:var(--accent)] p-7 text-white">
            <div className="pointer-events-none absolute -bottom-20 -right-12 h-52 w-52 rounded-full border-[30px] border-white/10" />
            <div className="text-sm text-white/75">Basis</div>
            <div className="num mt-3 text-4xl">−$2,492 loss</div>
            <p className="mt-3 text-white/80">Paid $9,483, worth $6,991 today. That’s the real number.</p>
          </div>
        </div>
      </section>

      {/* What you get */}
      <section className="py-16">
        <h2 className="text-4xl sm:text-5xl">What you <span className="serif text-[1.1em]">get</span></h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ['Your statement', 'Every stock you hold: what you paid, what it’s worth, profit or loss.', `/w/${DEMO}`, 'See an example'],
            ['A tax report', 'Every sale matched to its purchase, gains by year. Download as CSV or PDF.', `/w/${examples[1].address}/tax`, 'See an example'],
            ['Answers in chat', 'Ask “did I make money on SanDisk?” and get the answer with the numbers.', '/ask', 'Try the chat'],
          ].map(([t, d, href, cta]) => (
            <Link key={t} href={href} className="card lift group flex flex-col border-0">
              <div className="text-xl font-semibold tracking-tight">{t}</div>
              <p className="mt-2 flex-1 text-[color:var(--muted)]">{d}</p>
              <span className="mt-6 text-sm font-semibold text-sky-400">{cta} <span className="inline-block transition group-hover:translate-x-1">→</span></span>
            </Link>
          ))}
        </div>
        <p className="mt-8 text-sm text-[color:var(--muted)]">Works for all {stats.tokens} tokenized stocks on Base. Just paste a wallet address: no sign-up, no wallet connection. When Basis doesn’t know what you paid, it says so instead of guessing.</p>
      </section>

      {/* Close */}
      <section className="relative mb-16 overflow-hidden rounded-[2.5rem] bg-[color:var(--accent)] px-6 py-16 text-center text-white">
        <div className="pointer-events-none absolute -bottom-32 -right-20 h-80 w-80 rounded-full border-[48px] border-white/10" />
        <h2 className="relative text-4xl font-semibold sm:text-5xl">See your <span className="serif text-[1.1em]">real</span> P&amp;L.</h2>
        <div className="relative mt-8 flex justify-center gap-3"><Link href="/ask" className="press rounded-full bg-white px-6 py-3 font-semibold text-[#0b0b0d]">Ask for your statement</Link><Link href={`/w/${DEMO}`} className="press rounded-full bg-black/80 px-6 py-3 font-semibold">See a real wallet</Link></div>
      </section>
    </div>
  )
}
