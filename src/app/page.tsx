import Link from 'next/link'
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
      <div className="gridbg pointer-events-none absolute inset-x-[-50vw] top-[-6rem] h-[900px]" />
      <div className="pointer-events-none absolute left-1/2 top-[-10rem] h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[color:var(--accent)]/20 blur-[120px]" />

      {/* Hero */}
      <section className="relative pt-14 text-center sm:pt-20">
        <Link href="/actions" className="enter inline-flex items-center gap-2 rounded-full border rule bg-white/[.03] px-3 py-1 text-xs text-[color:var(--muted)] hover:text-[color:var(--ink)]">
          <span className="live">{stats.withAction} corporate actions on Base so far</span><span>→</span>
        </Link>
        <h1 className="enter mx-auto mt-6 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-7xl">
          Your stock split.<br /><span className="wordmark">Not your profit.</span>
        </h1>
        <p className="enter enter-2 mx-auto mt-5 max-w-md text-[color:var(--muted)]">Real cost basis and P&amp;L for tokenized stocks on Base.</p>
        <div className="enter enter-2 mt-8 flex justify-center gap-3">
          <Link href="/ask" className="btn press px-5 py-2.5">Ask for your statement</Link>
          <Link href={`/w/${DEMO}`} className="btn-ghost press px-5 py-2.5">See a real wallet</Link>
        </div>

        {/* Product */}
        <div className="enter enter-3 frame mx-auto mt-16 max-w-5xl overflow-hidden text-left">
          <div className="flex items-center gap-3 border-b rule px-4 py-3 text-xs text-[color:var(--muted)]">
            <span className="flex gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-white/10" /><i className="h-2.5 w-2.5 rounded-full bg-white/10" /><i className="h-2.5 w-2.5 rounded-full bg-white/10" /></span>
            <span className="num ml-2">Statement · 0xf530…fa275</span>
            <span className="ml-auto flex gap-1"><span className="rounded bg-[color:var(--accent)] px-2 py-0.5 text-white">FIFO</span><span className="px-2 py-0.5">LIFO</span><span className="px-2 py-0.5">HIFO</span></span>
          </div>
          <div className="grid grid-cols-2 border-b rule sm:grid-cols-4">
            {[['Value', '$6,990', ''], ['Cost', '$9,483', ''], ['Unrealised', '−$2,492', 'text-[color:var(--bad)]'], ['Tracker says', '+$46,443', 'text-[color:var(--muted)] line-through']].map(([k, v, c]) => (
              <div key={k} className="border-r rule p-4 last:border-r-0"><div className="text-xs text-[color:var(--muted)]">{k}</div><div className={`num mt-1 text-2xl ${c}`}>{v}</div></div>
            ))}
          </div>
          <div className="grid lg:grid-cols-[1.4fr_1fr]">
            <table className="w-full text-sm">
              <thead><tr><th className="th">Position</th><th className="th text-right">Raw</th><th className="th text-right">Shares</th><th className="th text-right">$/share</th></tr></thead>
              <tbody>
                <tr><td className="td"><b className="font-medium">SNDKc</b> <span className="text-[color:var(--muted)]">SanDisk</span></td><td className="td num text-right">10.1668</td><td className="td num text-right">81.33</td><td className="td num text-right">$932.76 → <span className="text-sky-400">$116.59</span></td></tr>
                <tr><td className="td text-[color:var(--muted)]">Lot 1 · USDC swap</td><td className="td num text-right text-[color:var(--muted)]">10.1668</td><td className="td num text-right text-[color:var(--muted)]">×8</td><td className="td text-right"><span className="rounded border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] text-emerald-300">HIGH</span></td></tr>
              </tbody>
            </table>
            <div className="border-t rule p-4 lg:border-l lg:border-t-0">
              <div className="text-xs text-[color:var(--muted)]">Corporate action</div>
              <div className="mt-2 flex items-center gap-2"><span className="rounded bg-[color:var(--accent)] px-2 py-0.5 text-[11px] text-white">SPLIT</span><span className="num text-sm">1 → 8 · 2026-11-20</span></div>
              <p className="mt-2 text-sm text-[color:var(--muted)]">Balance unchanged. Cost per share ÷ 8.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Bento */}
      <section id="how" className="scroll-mt-20 py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How it stays honest</h2>
          <p className="text-sm text-[color:var(--muted)]">Read-only · straight from Base · no sign-up</p>
        </div>
        <div className="grid gap-4 md:grid-cols-6">
          {/* split visual */}
          <div className="bento md:col-span-4">
            <div className="text-sm font-medium">Splits change shares, not tokens</div>
            <div className="text-sm text-[color:var(--muted)]">1 raw token stays 1. It just counts as 8 shares.</div>
            <div className="relative mt-8 flex h-28 items-center justify-center gap-10">
              <div className="relative h-20 w-20">
                <div className="split-one absolute inset-0 grid place-items-center rounded-xl bg-[color:var(--accent)] text-sm font-semibold text-white">1 share</div>
                <div className="absolute inset-0 grid grid-cols-4 gap-1">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="split-piece rounded bg-[color:var(--accent)]/80" style={{ animationDelay: `${i * 0.03}s` }} />)}</div>
              </div>
              <div className="num space-y-1 text-sm"><div><span className="text-[color:var(--muted)]">raw</span> 1.0000 <span className="text-[color:var(--good)]">same</span></div><div><span className="text-[color:var(--muted)]">shares</span> 1 → 8</div><div><span className="text-[color:var(--muted)]">cost/share</span> $720 → $90</div></div>
            </div>
          </div>
          {/* versus */}
          <div className="bento md:col-span-2">
            <div className="text-sm font-medium">Same wallet, two answers</div>
            <div className="mt-6 space-y-3">
              <div className="flex items-baseline justify-between rounded-lg bg-red-400/5 px-3 py-2"><span className="text-xs text-[color:var(--muted)]">Tracker</span><span className="num text-xl text-[color:var(--bad)]">+705%</span></div>
              <div className="flex items-baseline justify-between rounded-lg bg-emerald-400/5 px-3 py-2"><span className="text-xs text-[color:var(--muted)]">Basis</span><span className="num text-xl text-[color:var(--good)]">+0.6%</span></div>
            </div>
          </div>
          {/* pipeline */}
          <div className="bento md:col-span-3">
            <div className="text-sm font-medium">Address in, statement out</div>
            <div className="relative mt-8">
              <div className="absolute left-4 right-4 top-5 h-px bg-white/10" />
              <div className="absolute left-4 right-4 top-[18px] h-1 overflow-hidden"><div className="runner h-1 w-10 rounded-full bg-gradient-to-r from-transparent via-sky-400 to-transparent" /></div>
              <div className="relative grid grid-cols-4 text-center text-xs">
                {['Transfers', 'Prices', 'Splits', 'Lots'].map((t, i) => <div key={t}><div className="num mx-auto grid h-10 w-10 place-items-center rounded-lg border rule bg-[color:var(--panel)] text-xs text-sky-400">0{i + 1}</div><div className="mt-2 text-[color:var(--muted)]">{t}</div></div>)}
              </div>
            </div>
          </div>
          {/* labels */}
          <div className="bento md:col-span-3">
            <div className="text-sm font-medium">Unknown stays unknown</div>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px]">
              {[['UNKNOWN BASIS', A], ['UNMATCHED', 'border-red-400/30 bg-red-400/10 text-red-300'], ['NO EVENT', 'border-white/15 bg-white/5 text-zinc-400'], ['HIGH', 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'], ['MEDIUM', 'border-sky-400/30 bg-sky-400/10 text-sky-300'], ['ASSUMED', A]].map(([t, c]) => (
                <span key={t} className={`num rounded-md border px-2 py-1 ${c}`}>{t}</span>
              ))}
            </div>
            <div className="mt-4 text-sm text-[color:var(--muted)]">Gaps are flagged, never set to zero.</div>
          </div>
          {/* agent */}
          <div className="bento md:col-span-4">
            <div className="text-sm font-medium">Just ask</div>
            <div className="mt-5 space-y-2 text-sm">
              <div className="ml-auto w-fit rounded-lg bg-[color:var(--accent)] px-3 py-2 text-white">My P&amp;L on 0xf530…fa275?</div>
              <div className="num text-[11px] text-[color:var(--muted)]">✓ statement · ✓ corporate actions</div>
              <div className="w-fit rounded-lg border rule bg-white/[.03] px-3 py-2">Down <b>$2,492</b> on SanDisk. The split isn’t profit. <span className="text-sky-400 underline">PDF</span></div>
            </div>
          </div>
          {/* stats */}
          <div className="bento md:col-span-2">
            <div className="text-sm font-medium">Coverage</div>
            <div className="num mt-5 space-y-2">
              <div className="flex justify-between"><span className="text-[color:var(--muted)]">stocks</span><span className="text-xl">{stats.tokens}</span></div>
              <Link href="/actions" className="flex justify-between hover:text-sky-400"><span className="text-[color:var(--muted)]">actions →</span><span className="text-xl text-sky-400">{stats.withAction}</span></Link>
              <div className="flex justify-between"><span className="text-[color:var(--muted)]">price feeds</span><span className="text-xl">{stats.withFeed}</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Close */}
      <section className="relative mb-16 overflow-hidden rounded-3xl border rule px-6 py-16 text-center">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_100%,rgba(47,107,255,.35),transparent)]" />
        <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">See your real P&amp;L.</h2>
        <div className="relative mt-6 flex justify-center gap-3"><Link href="/ask" className="btn press px-5 py-2.5">Ask for your statement</Link><Link href={`/w/${DEMO}`} className="btn-ghost press px-5 py-2.5">See a real wallet</Link></div>
      </section>
    </div>
  )
}
