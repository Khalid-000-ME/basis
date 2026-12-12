'use client'
import { useState } from 'react'

/** Downloads the PDF statement, including cost overrides entered in this browser. */
export default function DownloadPdf({ address, method = 'FIFO', className = 'btn' }: { address: string; method?: string; className?: string }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null)
  async function go() {
    setBusy(true); setErr(null)
    try {
      let overrides = {}
      try { overrides = JSON.parse(localStorage.getItem(`basis:overrides:${address.toLowerCase()}`) || '{}') } catch {}
      const r = await fetch(`/api/wallet/${address}/pdf?method=${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ overrides }) })
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`)
      const name = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1] ?? 'basis-statement.pdf'
      const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = name; a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    } catch (e: any) { setErr(e.message) } finally { setBusy(false) }
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button onClick={go} disabled={busy} className={className}>{busy ? 'Preparing PDF…' : 'Download PDF'}</button>
      {err && <span className="text-xs text-[color:var(--bad)]">{err}</span>}
    </span>
  )
}
