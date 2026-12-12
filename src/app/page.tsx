import Link from 'next/link'
import AsciiBackdrop from '@/components/AsciiBackdrop'
import { tokens, multipliers } from '@/lib/data/registry'
import examples from '../../data/examples.json'

export const revalidate = 600
const DEMO = examples[0].address
const A = 'border-amber-400/30 bg-amber-400/10 text-amber-300'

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

      {/* Bento */}
      <section id="how" className="scroll-mt-20 py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-semibold sm:text-5xl">How it stays <span className="serif text-[1.1em]">honest</span></h2>
          <p className="text-sm text-[color:var(--muted)]">Read-only · straight from Base · no sign-up</p>
        </div>
        <div className="grid gap-4 md:grid-cols-6">
          {/* split visual */}
          <div className="bento md:col-span-4">
            <div className="text-base font-medium tracking-tight">Splits change shares, not tokens</div>
            <div className="text-sm text-[color:var(--muted)]">1 raw token stays 1. It just counts as 8 shares.</div>
            <div className="relative mt-8 flex h-28 items-center justify-center gap-10">
              <div className="relative h-20 w-20">
                <div className="split-one absolute inset-0 grid place-items-center rounded-2xl bg-[color:var(--accent)] text-sm font-bold text-white">1 share</div>
                <div className="absolute inset-0 grid grid-cols-4 gap-1">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="split-piece rounded-md bg-[color:var(--accent)]" style={{ animationDelay: `${i * 0.03}s` }} />)}</div>
              </div>
              <div className="num space-y-1 text-sm"><div><span className="text-[color:var(--muted)]">raw</span> 1.0000 <span className="text-[color:var(--good)]">same</span></div><div><span className="text-[color:var(--muted)]">shares</span> 1 → 8</div><div><span className="text-[color:var(--muted)]">cost/share</span> $720 → $90</div></div>
            </div>
          </div>
          {/* versus */}
          <div className="bento md:col-span-2">
            <div className="text-base font-medium tracking-tight">Same wallet, two answers</div>
            <div className="mt-6 space-y-3">
              <div className="flex items-baseline justify-between rounded-2xl bg-red-400/10 px-3 py-2"><span className="text-xs text-[color:var(--muted)]">Tracker</span><span className="num text-xl text-[color:var(--bad)]">+705%</span></div>
              <div className="flex items-baseline justify-between rounded-2xl bg-emerald-400/10 px-3 py-2"><span className="text-xs text-[color:var(--muted)]">Basis</span><span className="num text-xl text-[color:var(--good)]">+0.6%</span></div>
            </div>
          </div>
          {/* pipeline */}
          <div className="bento md:col-span-3">
            <div className="text-base font-medium tracking-tight">Address in, statement out</div>
            <div className="relative mt-8">
              <div className="absolute left-4 right-4 top-5 h-px bg-white/10" />
              <div className="absolute left-4 right-4 top-[18px] h-1 overflow-hidden"><div className="runner h-1 w-10 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent" /></div>
              <div className="relative grid grid-cols-4 text-center text-xs">
                {['Transfers', 'Prices', 'Splits', 'Lots'].map((t, i) => <div key={t}><div className="num mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#26272c] text-xs font-bold text-white">0{i + 1}</div><div className="mt-2 text-[color:var(--muted)]">{t}</div></div>)}
              </div>
            </div>
          </div>
          {/* labels */}
          <div className="bento md:col-span-3">
            <div className="text-base font-medium tracking-tight">Unknown stays unknown</div>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
              {[['UNKNOWN BASIS', A], ['UNMATCHED', 'border-red-400/30 bg-red-400/10 text-red-300'], ['NO EVENT', 'border-white/15 bg-white/5 text-zinc-400'], ['HIGH', 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'], ['MEDIUM', 'border-sky-400/30 bg-sky-400/10 text-sky-300'], ['ASSUMED', A]].map(([t, c]) => (
                <span key={t} className={`num rounded-full border px-3 py-1 ${c}`}>{t}</span>
              ))}
            </div>
            <div className="mt-4 text-sm text-[color:var(--muted)]">Gaps are flagged, never set to zero.</div>
          </div>
          {/* agent */}
          <div className="bento md:col-span-4">
            <div className="text-base font-medium tracking-tight">Just ask</div>
            <div className="mt-5 space-y-2 text-sm">
              <div className="ml-auto w-fit rounded-2xl rounded-br-md bg-[color:var(--accent)] px-4 py-2.5 text-white">My P&amp;L on 0xf530…fa275?</div>
              <div className="num text-[11px] text-[color:var(--muted)]">✓ statement · ✓ corporate actions</div>
              <div className="w-fit rounded-2xl rounded-bl-md bg-[#f4f4f1] px-4 py-2.5 text-[#0b0b0d]">Down <b>$2,492</b> on SanDisk. The split isn’t profit. <span className="font-semibold text-[color:var(--accent)] underline">PDF</span></div>
            </div>
          </div>
          {/* stats */}
          <div className="bento md:col-span-2">
            <div className="text-base font-medium tracking-tight">Coverage</div>
            <div className="num mt-5 space-y-2">
              <div className="flex justify-between"><span className="text-[color:var(--muted)]">stocks</span><span className="text-xl">{stats.tokens}</span></div>
              <Link href="/actions" className="flex justify-between hover:text-sky-400"><span className="text-[color:var(--muted)]">actions →</span><span className="text-xl text-sky-400">{stats.withAction}</span></Link>
              <div className="flex justify-between"><span className="text-[color:var(--muted)]">price feeds</span><span className="text-xl">{stats.withFeed}</span></div>
            </div>
          </div>
        </div>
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
