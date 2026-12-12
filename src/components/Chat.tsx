'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import Markdown from './Markdown'
import { Badge, usd, signed, tone, num } from './ui'
import DownloadPdf from './DownloadPdf'

type Step = { id: string; name: string; args: any; ok?: boolean; result?: any; error?: string }
type Turn = { role: 'user' | 'assistant'; content: string; steps?: Step[]; model?: string; error?: string; pending?: boolean }

const LABEL: Record<string, string> = {
  get_statement: 'Reading the wallet’s statement from Base',
  get_lots: 'Reconstructing tax lots',
  get_realised: 'Matching disposals to lots',
  list_corporate_actions: 'Checking corporate actions',
}

import { getRecent } from './recent'
const suggestionsFor = (w?: string) => w ? [
  { label: 'Show my statement', text: `Show my statement for ${w}`, send: true },
  { label: 'Did I make money?', text: `Did I make money overall on ${w}? Explain any splits.`, send: true },
  { label: 'My realised gains this year', text: `What are my realised gains for ${new Date().getFullYear()} on ${w}?`, send: true },
  { label: 'Which stocks have split?', text: 'Which tokenized stocks on Base have had a split or other corporate action?', send: true },
] : [
  { label: 'Show my statement', text: 'Show my statement for ', send: false },
  { label: 'Did I make money?', text: 'Did I make money on ', send: false },
  { label: 'My realised gains this year', text: `What are my realised gains for ${new Date().getFullYear()} on `, send: false },
  { label: 'Which stocks have split?', text: 'Which tokenized stocks on Base have had a split or other corporate action?', send: true },
]

/** All cost overrides the user entered on Lots pages, so the agent's numbers match theirs. */
function allOverrides() {
  const out: Record<string, unknown> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!
    if (k.startsWith('basis:overrides:')) { try { out[k.slice(16)] = JSON.parse(localStorage.getItem(k)!) } catch {} }
  }
  return out
}

function StatementCard({ r }: { r: any }) {
  if (!r?.positions) return null
  return (
    <div className="mt-3 overflow-hidden rounded-3xl border rule bg-[var(--sunk)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b rule px-3 py-2 text-xs">
        <span className="num text-[color:var(--muted)]">{r.address.slice(0, 8)}…{r.address.slice(-6)} · {r.method} · history {r.history}</span>
        <span className="flex items-center gap-3">
          <DownloadPdf address={r.address} method={r.method} className="btn-ghost py-1 text-xs" />
          <Link href={r.links.holdings} className="rounded-full bg-[color:var(--accent)] px-3 py-1 font-semibold text-white">Open statement →</Link>
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 px-3 py-3 text-center">
        <div><div className="eyebrow">Value</div><div className="num font-semibold">{usd(r.totals.valueUsd)}</div></div>
        <div><div className="eyebrow">Unrealised</div><div className={`num font-semibold ${tone(r.totals.unrealisedUsd)}`}>{signed(r.totals.unrealisedUsd)}</div></div>
        <div><div className="eyebrow">Realised</div><div className={`num font-semibold ${tone(r.totals.realisedUsd)}`}>{signed(r.totals.realisedUsd)}</div></div>
      </div>
      {r.positions.length > 0 && (
        <table className="w-full border-t rule text-xs">
          <tbody>{r.positions.slice(0, 6).map((p: any) => (
            <tr key={p.symbol} className="border-b rule last:border-0">
              <td className="px-3 py-1.5 font-semibold">{p.symbol}</td>
              <td className="num px-2 py-1.5 text-right">{num(p.shares, 2)} sh</td>
              <td className="num px-2 py-1.5 text-right">{p.valueUsd == null ? 'no price' : usd(p.valueUsd)}</td>
              <td className={`num px-2 py-1.5 text-right ${tone(p.unrealisedUsd)}`}>{signed(p.unrealisedUsd)}</td>
              <td className="px-3 py-1.5 text-right space-x-1">
                <Badge k={p.priceSource} />
                {p.corporateActions?.map((a: any, i: number) => <Badge key={i} k={a.kind} />)}
                {p.lotsWithAssumedCost > 0 && <Badge k="assumed" />}
              </td>
            </tr>
          ))}</tbody>
        </table>
      )}
    </div>
  )
}

function Steps({ steps }: { steps: Step[] }) {
  return (
    <div className="mb-2 space-y-1">
      {steps.map(s => (
        <div key={s.id} className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${s.ok === undefined ? 'animate-pulse bg-amber-500' : s.ok ? 'bg-[color:var(--accent)]' : 'bg-[color:var(--bad)]'}`} />
          <span>{LABEL[s.name] ?? s.name}{s.args?.address ? ` · ${String(s.args.address).slice(0, 10)}…` : ''}{s.args?.symbol ? ` · ${s.args.symbol}` : ''}{s.args?.method ? ` · ${s.args.method}` : ''}{s.args?.year ? ` · ${s.args.year}` : ''}</span>
          {s.ok === undefined && <span>(first look at a wallet can take ~10s)</span>}
          {s.error && <span className="text-[color:var(--bad)]">— {s.error}</span>}
        </div>
      ))}
    </div>
  )
}

export type { Turn }

export default function Chat({ turns, setTurns, busy, setBusy, autoSend }: {
  turns: Turn[]; setTurns: (f: (t: Turn[]) => Turn[]) => void; busy: boolean; setBusy: (b: boolean) => void; autoSend?: string
}) {
  const [input, setInput] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLInputElement>(null)
  const [wallet, setWallet] = useState<string>()
  useEffect(() => setWallet(getRecent()[0]?.address), [])
  const sent = useRef(false)
  useEffect(() => { if (autoSend && !sent.current && !turns.length) { sent.current = true; send(autoSend) } }) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [turns])

  async function send(text = input) {
    const q = text.trim(); if (!q || busy) return
    setInput(''); setBusy(true)
    const history = [...turns.filter(t => !t.error).map(t => ({ role: t.role, content: t.content })), { role: 'user' as const, content: q }]
    setTurns(t => [...t, { role: 'user', content: q }, { role: 'assistant', content: '', steps: [], pending: true }])
    const patch = (f: (t: Turn) => Turn) => setTurns(ts => [...ts.slice(0, -1), f(ts[ts.length - 1])])
    try {
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages: history, overrides: allOverrides() }) })
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`)
      const reader = r.body.getReader(), dec = new TextDecoder()
      let buf = ''
      for (;;) {
        const { value, done } = await reader.read(); if (done) break
        buf += dec.decode(value, { stream: true })
        let i
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1); if (!line.trim()) continue
          const e = JSON.parse(line)
          if (e.type === 'tool_call') patch(t => ({ ...t, steps: [...(t.steps ?? []), { id: e.id, name: e.name, args: e.args }] }))
          else if (e.type === 'tool_result') patch(t => ({ ...t, steps: t.steps!.map(s => s.id === e.id ? { ...s, ok: e.ok, result: e.result, error: e.error } : s) }))
          else if (e.type === 'answer') patch(t => ({ ...t, content: e.content, model: e.model, pending: false }))
          else if (e.type === 'error') patch(t => ({ ...t, error: e.error, pending: false }))
        }
      }
    } catch (e: any) { patch(t => ({ ...t, error: e.message, pending: false })) }
    finally { setBusy(false) }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-6">
        {!turns.length && (
          <div className="mx-auto flex h-full max-w-xl flex-col items-center justify-center space-y-5 text-center">
            <svg width="44" height="44" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2f6bff" /><rect x="6" y="14" width="12" height="2.4" rx="1.2" fill="#fff" /></svg>
            <h2 className="text-3xl">What do you want to <span className="serif text-[1.1em]">know?</span></h2>
            <p className="text-sm text-[color:var(--muted)]">{wallet ? <>Asking about your last wallet, <span className="num">{wallet.slice(0, 6)}…{wallet.slice(-4)}</span>. Paste another address any time.</> : 'Include your Base wallet address or ENS name in the question.'}</p>
            <div className="flex flex-wrap justify-center gap-2">{suggestionsFor(wallet).map(s => <button key={s.label} onClick={() => s.send ? send(s.text) : (setInput(s.text), box.current?.focus())} className="rounded-full bg-[var(--chip)] px-4 py-2 text-left text-sm transition hover:bg-[var(--chip-hover)]">{s.label}</button>)}</div>
          </div>
        )}
        {turns.map((t, i) => t.role === 'user' ? (
          <div key={i} className="flex justify-end"><div className="max-w-[85%] rounded-3xl rounded-br-md bg-[color:var(--accent)] px-5 py-3 text-white">{t.content}</div></div>
        ) : (
          <div key={i} className="flex max-w-full gap-3"><span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--chip)]"><svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2f6bff" /><rect x="6" y="14" width="12" height="2.4" rx="1.2" fill="#fff" /></svg></span><div className="min-w-0 flex-1">
            {!!t.steps?.length && <Steps steps={t.steps} />}
            {t.steps?.filter(s => s.name === 'get_statement' && s.ok).map(s => <StatementCard key={s.id} r={s.result} />)}
            {t.pending && !t.steps?.length && <div className="animate-pulse text-sm text-[color:var(--muted)]">Thinking…</div>}
            {t.content && <div className="mt-2 text-[15px]"><Markdown>{t.content}</Markdown></div>}
            {t.error && <p className="mt-2 text-sm text-[color:var(--bad)]">Something went wrong: {t.error}</p>}
            {t.model && <div className="mt-1 font-mono text-[10px] text-[color:var(--muted)]">{t.model.replace('nvidia/', '')} · numbers from Basis tools, not the model</div>}
          </div></div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={e => { e.preventDefault(); send() }} className="m-3 flex items-center gap-2 rounded-full bg-[var(--sunk)] p-1.5 pl-5">
        <input ref={box} value={input} onChange={e => setInput(e.target.value)} disabled={busy} placeholder="Ask about your wallet, e.g. “Show my statement for 0x…”"
          className="w-full bg-transparent py-2 outline-none placeholder:text-[color:var(--muted)]" />
        <button className="btn px-6 py-2.5" disabled={busy || !input.trim()}>{busy ? '…' : 'Ask'}</button>
      </form>
    </div>
  )
}
