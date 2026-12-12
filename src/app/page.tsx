import Link from 'next/link'
import AsciiWave from '@/components/AsciiWave'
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
      {/* Hero */}
      <section className="relative -mt-8 flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center text-center">
        <div className="absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 opacity-90"><AsciiWave /></div>
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 bg-[radial-gradient(38%_32%_at_50%_50%,var(--paper)_35%,transparent)]" />
        <div className="relative">
          <div className="enter dotmatrix text-5xl text-[color:var(--accent)] sm:text-7xl">YOUR STOCK SPLIT</div>
          <div className="enter enter-2 mt-3 inline-block -rotate-2 bg-[color:var(--accent)] px-5 py-1.5 text-4xl font-black uppercase tracking-tight text-white sm:text-6xl">Not your profit</div>
          <p className="enter enter-2 mx-auto mt-7 max-w-md text-lg text-[color:var(--muted)]">Real cost basis and P&amp;L for tokenized stocks on Base.</p>
          <p className="enter enter-2 num mt-1 text-sm text-[color:var(--muted)]">{stats.tokens} stocks · <span className="text-sky-400">{stats.withAction} corporate actions</span> · read-only</p>
          <div className="enter enter-3 mt-8 flex justify-center gap-3">
            <Link href="/ask" className="btn press px-6 py-3 text-base">Ask for your statement</Link>
            <Link href={`/w/${DEMO}`} className="btn-ghost press px-6 py-3 text-base">See a real wallet ↗</Link>
          </div>
        </div>
      </section>

      {/* Timeline story */}
      <section id="how" className="scroll-mt-20 py-24">
        <span className="pill">A real wallet on Base</span>
        <h2 className="mt-5 max-w-3xl text-4xl sm:text-5xl">What happened to <span className="serif text-[1.1em]">one</span> SanDisk buyer</h2>
        <div className="relative mt-16 grid gap-10 md:grid-cols-3">
          <div className="absolute left-[16.6%] right-[16.6%] top-[7px] hidden h-px bg-[color:var(--accent)] md:block" />
          {[
            ['Nov 11', 'Bought', 'Paid $9,483 for 10.17 SanDisk tokens. One token was one share.', '10.17 tokens = 10.17 shares'],
            ['Nov 20', 'SanDisk split 1 → 8', 'Still 10.17 tokens. Each token now counts as 8 shares.', '10.17 tokens = 81.33 shares'],
            ['Today', 'Priced per token', 'One token trades at about $688. Not per share.', '10.17 × $688 = $6,991'],
          ].map(([when, title, body, math], i) => (
            <div key={when} className="relative text-center">
              <span className={`relative mx-auto block h-3.5 w-3.5 rounded-full ${i < 2 ? 'bg-[color:var(--accent)]' : 'border-2 border-white bg-[color:var(--paper)]'}`} />
              <div className="mt-5 text-lg font-semibold">{when}</div>
              <div className="text-sm text-[color:var(--muted)]">{title}</div>
              <p className="mx-auto mt-4 max-w-xs text-[color:var(--muted)]">{body}</p>
              <div className="num mx-auto mt-4 w-fit rounded-full bg-[color:var(--panel)] px-4 py-2 text-sm">{math}</div>
            </div>
          ))}
        </div>
        <div className="mt-16 grid items-center gap-10 lg:grid-cols-[1fr_440px]">
          <div className="space-y-4">
            <div className="rounded-[2rem] bg-red-400/10 p-7">
              <div className="text-sm text-red-300">A normal portfolio tracker</div>
              <div className="num mt-2 text-4xl">+$46,443 profit</div>
              <p className="mt-2 text-[color:var(--muted)]">81 shares × the per-token price. The money doesn’t exist.</p>
            </div>
            <div className="relative overflow-hidden rounded-[2rem] bg-[color:var(--accent)] p-7 text-white">
              <div className="text-sm text-white/75">Basis</div>
              <div className="num mt-2 text-4xl">−$2,492 loss</div>
              <p className="mt-2 text-white/80">Paid $9,483, worth $6,991 today. The real number.</p>
            </div>
          </div>
        {/* Product */}
        <div className="space-y-4 rounded-[2.5rem] border rule bg-[#111214] p-4">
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
        </div>
      </section>

      {/* What you get: list */}
      <section className="py-16">
        <h2 className="text-4xl sm:text-5xl">What you <span className="serif text-[1.1em]">get</span></h2>
        <div className="mt-10 overflow-hidden rounded-[2rem] border rule">
          {[
            ['▤', 'Your statement', 'Every stock you hold: what you paid, what it’s worth, profit or loss.', 'Holdings', `/w/${DEMO}`],
            ['%', 'Tax report', 'Every sale matched to its purchase. Gains by year, CSV or PDF.', 'Realised', `/w/${examples[1].address}/tax`],
            ['≡', 'Lots', 'Each purchase kept in raw tokens, so a split never edits what you paid.', 'Cost basis', `/w/${DEMO}/lots`],
            ['✦', 'Chat', 'Ask “did I make money on SanDisk?” and get the numbers back.', 'Agent', '/ask'],
            ['⇅', 'Corporate actions', `All ${stats.withAction} splits and dividends on Base, read from the chain.`, 'Public', '/actions'],
          ].map(([icon, t, d, tag, href]) => (
            <Link key={t} href={href} className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 border-t rule px-5 py-4 transition first:border-t-0 hover:bg-white/[.03] md:grid-cols-[auto_220px_1fr_140px_auto]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[color:var(--accent)] text-white">{icon}</span>
              <span className="font-semibold">{t}</span>
              <span className="hidden text-sm text-[color:var(--muted)] md:block">{d}</span>
              <span className="hidden items-center gap-2 text-sm text-sky-400 md:flex"><span className="h-1.5 w-1.5 rounded-full bg-sky-400" />{tag}</span>
              <span className="rounded-full border rule px-4 py-1.5 text-sm transition group-hover:bg-white group-hover:text-black">Open ↗</span>
            </Link>
          ))}
        </div>
        <p className="mt-6 text-sm text-[color:var(--muted)]">No sign-up, no wallet connection. When Basis doesn’t know what you paid, it says so instead of guessing.</p>
      </section>

      {/* Close */}
      <section className="relative mb-16 overflow-hidden rounded-[2.5rem] border rule bg-[color:var(--panel)] px-6 py-24 text-center">
        <div className="absolute inset-0 opacity-80"><AsciiWave mid={0.62} amp={0.18} band={0.5} dense /></div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(45%_45%_at_50%_45%,var(--panel)_40%,transparent)]" />
        <h2 className="relative text-4xl sm:text-5xl">See your <span className="serif text-[1.1em]">real</span> P&amp;L.</h2>
        <p className="relative mt-3 text-[color:var(--muted)]">Paste a wallet. Get the statement in about ten seconds.</p>
        <div className="relative mt-8 flex justify-center gap-3"><Link href="/ask" className="btn press px-6 py-3">Ask for your statement</Link><Link href={`/w/${DEMO}`} className="btn-ghost press px-6 py-3">See a real wallet ↗</Link></div>
      </section>

      {/* Floating CTA */}
      <div className="fixed bottom-5 right-5 z-30 hidden items-center gap-3 rounded-full border rule bg-[color:var(--panel)] py-1.5 pl-5 pr-1.5 shadow-2xl sm:flex">
        <span className="text-sm">Got a wallet on Base?</span>
        <Link href="/ask" className="btn press px-5 py-2">Check it</Link>
      </div>
    </div>
  )
}
