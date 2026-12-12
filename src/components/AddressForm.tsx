'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
export default function AddressForm({ examples = [] }: { examples?: { label: string; address: string }[] }) {
  const r = useRouter()
  const [q, setQ] = useState(''), [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false)
  async function go(v = q) {
    setErr(null); setBusy(true)
    try {
      const res = await fetch(`/api/resolve?q=${encodeURIComponent(v.trim())}`); const j = await res.json()
      if (!res.ok) throw new Error(j.error); r.push(`/w/${j.address}`)
    } catch (e: any) { setErr(e.message); setBusy(false) }
  }
  return (
    <div>
      <form onSubmit={e => { e.preventDefault(); go() }} className="flex items-center gap-2 rounded-full bg-[color:var(--panel)] p-1.5 pl-5">
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Paste a Base address, ENS or Basename"
          className="num w-full bg-transparent py-2 text-base outline-none placeholder:text-[color:var(--muted)]" />
        <button className="btn whitespace-nowrap px-6 py-2.5" disabled={!q.trim() || busy}>{busy ? '…' : 'Open statement'}</button>
      </form>
      {err && <p className="mt-2 text-sm text-[color:var(--bad)]">{err}</p>}
      {examples.length > 0 && <p className="mt-3 text-sm text-[color:var(--muted)]">Try a real holder: {examples.map((e, i) => <span key={e.address}>{i > 0 && ' · '}<button className="underline hover:text-[color:var(--ink)]" onClick={() => r.push(`/w/${e.address}`)}>{e.label}</button></span>)}</p>}
    </div>
  )
}
