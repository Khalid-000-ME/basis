import Link from 'next/link'
import { tokens, multipliers } from '@/lib/data/registry'
import examples from '../../data/examples.json'

export const revalidate = 600
const DEMO = examples[0].address

function Section({ tag, dim, bright, aside, children }: { tag: string; dim: string; bright: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col justify-center gap-12 py-24 lg:min-h-[64vh]">
      <span className="pill w-fit">{tag}</span>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h2 className="text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl"><span className="text-[color:var(--muted)]">{dim}</span><br />{bright}</h2>
        {aside && <p className="max-w-xs text-sm text-[color:var(--muted)]">{aside}</p>}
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
      {/* Hero */}
      <section className="glow relative mt-2 flex flex-col justify-between overflow-hidden rounded-3xl border rule px-6 pb-12 pt-12 sm:px-12 lg:min-h-[calc(100vh-8rem)]">
        <h1 className="enter wordmark text-[22vw] font-semibold leading-[0.9] tracking-[-0.06em] sm:text-[11rem]">Basis</h1>
        <div className="mt-10 grid items-end gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="enter enter-2 space-y-6">
            <p className="max-w-sm text-[color:var(--muted)]">
              Cost basis for tokenized stocks on Base. <b className="font-medium text-[color:var(--ink)]">Splits never look like profit.</b>
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/ask" className="btn press px-5 py-2.5">Ask for your statement</Link>
              <Link href={`/w/${DEMO}`} className="btn-ghost press px-5 py-2.5">See the demo</Link>
            </div>
          </div>
          <div className="enter enter-3 frame overflow-hidden lg:[transform:perspective(1600px)_rotateY(-8deg)_rotateX(4deg)]">
            <div className="flex items-center gap-3 border-b rule px-4 py-2.5 text-xs text-[color:var(--muted)]">
              <span className="grid h-5 w-5 place-items-center rounded bg-[color:var(--accent)] text-[10px] text-white">B</span>
              <span className="num truncate">0xf530…fa275</span>
              <span className="ml-auto rounded bg-[color:var(--accent)] px-2 py-0.5 text-[10px] text-white">SPLIT 1→8</span>
            </div>
            <div className="grid grid-cols-3 gap-px bg-[color:var(--rule)] text-sm">
              {[['Paid', '$9,483', ''], ['Shares', '81.33', ''], ['P&L', '−$2,480', 'text-[color:var(--bad)]']].map(([k, v, c]) => (
                <div key={k} className="bg-[color:var(--panel)] p-4"><div className="text-xs text-[color:var(--muted)]">{k}</div><div className={`num mt-1 text-xl ${c}`}>{v}</div></div>
              ))}
            </div>
            <div className="flex items-center justify-between px-4 py-3 text-xs text-[color:var(--muted)]">
              <span>Trackers show <s className="text-[color:var(--bad)]">+$56,000</s></span><span className="num">$932.76 → $116.59 / share</span>
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <Section tag="Problem" dim="A tracker says +705%." bright="Basis says +0.6%." aside="After a 1→8 split, trackers count 8× the shares at the same price.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card lift"><div className="text-xs text-[color:var(--muted)]">Share-counting tracker</div><div className="num mt-3 text-4xl text-[color:var(--bad)]">+$5,075</div><div className="num mt-2 text-xs text-[color:var(--muted)]">8 shares × $724</div></div>
          <div className="card lift border-[color:var(--accent)]/50"><div className="text-xs text-[color:var(--muted)]">Basis</div><div className="num mt-3 text-4xl text-[color:var(--good)]">+$4.43</div><div className="num mt-2 text-xs text-[color:var(--muted)]">1 raw token × $724</div></div>
        </div>
      </Section>

      {/* How */}
      <Section tag="Process" dim="Paste an address." bright="Get a statement." aside="Read-only. Straight from Base.">
        <div className="grid gap-4 md:grid-cols-4">
          {[['Read', 'every transfer'], ['Price', 'what you paid'], ['Adjust', 'for splits'], ['Match', 'FIFO · LIFO · HIFO']].map(([t, d], i) => (
            <div key={t} className="relative">
              <div className="card lift"><div className="num text-xs text-sky-400">0{i + 1}</div><div className="mt-6 font-medium">{t}</div><div className="text-sm text-[color:var(--muted)]">{d}</div></div>
              {i < 3 && <svg className="absolute -right-4 top-1/2 hidden h-2 w-4 md:block" viewBox="0 0 16 8"><line className="flow" x1="0" y1="4" x2="16" y2="4" stroke="#60a5fa" strokeWidth="2" /></svg>}
            </div>
          ))}
        </div>
      </Section>

      {/* Honest */}
      <Section tag="Honest" dim="No guesses." bright="Unknown stays unknown.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[['UNKNOWN BASIS', 'No price seen'], ['UNMATCHED', 'Sold more than bought'], ['NO EVENT', 'Multiplier, no event'], ['CONFIDENCE', 'High · medium · assumed']].map(([t, d]) => (
            <div key={t} className="card lift"><div className="num text-xs text-amber-300">{t}</div><div className="mt-6 text-sm text-[color:var(--muted)]">{d}</div></div>
          ))}
        </div>
      </Section>

      {/* Agent */}
      <Section tag="Agent" dim="Don’t click around." bright="Just ask." aside="Nemotron explains. Basis does the maths.">
        <div className="frame max-w-2xl space-y-3 p-5 text-sm">
          <div className="ml-auto w-fit rounded-lg bg-[color:var(--accent)] px-3 py-2 text-white">My P&amp;L on 0xf530…fa275?</div>
          <div className="w-fit max-w-[85%] rounded-lg border rule bg-white/[.03] px-3 py-2">Down <b>$2,480</b> on SanDisk. The 1→8 split isn’t profit. <span className="text-sky-400 underline">Download PDF</span></div>
        </div>
        <div className="flex flex-wrap items-center gap-8">
          <Link href="/ask" className="btn press px-5 py-2.5">Ask for your statement</Link>
          <div className="num flex gap-8 text-sm text-[color:var(--muted)]">
            <span><b className="text-xl font-normal text-[color:var(--ink)]">{stats.tokens}</b> stocks</span>
            <Link href="/actions" className="hover:text-[color:var(--ink)]"><b className="text-xl font-normal text-sky-400">{stats.withAction}</b> actions →</Link>
            <span><b className="text-xl font-normal text-[color:var(--ink)]">{stats.withFeed}</b> feeds</span>
          </div>
        </div>
      </Section>
    </div>
  )
}
