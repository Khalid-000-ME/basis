'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { getRecent, removeRecent, type Recent } from './recent'
import { short, usd } from './ui'

export default function AddressForm({ autoFocus = false, sample }: { autoFocus?: boolean; sample?: string }) {
  const r = useRouter()
  const [q, setQ] = useState(''), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false)
  const [recent, setRecent] = useState<Recent[]>([])
  useEffect(() => setRecent(getRecent()), [])
  async function go(v = q) {
    const s = v.trim(); if (!s) return
    setErr(null); setBusy(true)
    try {
      const res = await fetch(`/api/resolve?q=${encodeURIComponent(s)}`); const j = await res.json()
      if (!res.ok) throw new Error(j.error || 'That doesn’t look like a Base address or name.')
      r.push(`/w/${j.address}`)
    } catch (e: any) { setErr(e.message); setBusy(false) }
  }
  return (
    <div>
      <form onSubmit={e => { e.preventDefault(); go() }} className="flex items-center gap-2 rounded-full border rule bg-[color:var(--panel)] p-1.5 pl-5 shadow-[0_10px_30px_-18px_rgba(0,0,0,.3)] focus-within:border-[color:var(--accent)]">
        <input value={q} onChange={e => { setQ(e.target.value); setErr(null) }} autoFocus={autoFocus} aria-label="Wallet address or name" spellCheck={false}
          placeholder="Paste your wallet address (0x…) or ENS name"
          className="num w-full min-w-0 bg-transparent py-2 text-[15px] outline-none placeholder:text-[color:var(--muted)]" />
        <button className="btn whitespace-nowrap px-5 py-2.5" disabled={!q.trim() || busy}>{busy ? 'Opening…' : 'Get statement'}</button>
      </form>
      {err && <p className="mt-2 pl-5 text-sm text-[color:var(--bad)]">{err}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2 pl-1 text-sm text-[color:var(--muted)]">
        {recent.length > 0 ? <>
          <span>Recent:</span>
          {recent.map(x => (
            <span key={x.address} className="group inline-flex items-center rounded-full bg-[color:var(--chip)] pl-3 text-[color:var(--ink)]">
              <Link href={`/w/${x.address}`} className="num py-1 text-xs hover:text-[color:var(--accent)]">{short(x.address)}{x.value != null ? ` · ${usd(x.value, 0)}` : ''}</Link>
              <button aria-label={`Forget ${x.address}`} onClick={() => { removeRecent(x.address); setRecent(getRecent()) }} className="px-2 py-1 text-xs text-[color:var(--muted)] hover:text-[color:var(--bad)]">×</button>
            </span>
          ))}
        </> : sample ? <span>No wallet handy? <Link href={`/w/${sample}`} className="text-[color:var(--accent)] hover:underline">View a sample statement</Link></span> : null}
      </div>
    </div>
  )
}
