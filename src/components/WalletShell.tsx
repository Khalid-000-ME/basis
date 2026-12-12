'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { Badge, short } from './ui'
import DownloadPdf from './DownloadPdf'

export function WalletShell({ address, data, method, setMethod, children }: { address: string; data: any; method?: string; setMethod?: (m: any) => void; children: ReactNode }) {
  const p = usePathname()
  const tabs = [['Holdings', `/w/${address}`], ['Lots', `/w/${address}/lots`], ['Realised & tax', `/w/${address}/tax`]]
  const cov = data?.coverage
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] bg-[color:var(--panel)] p-4 pr-5">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-lg font-semibold text-white" style={{ background: `hsl(${parseInt(address.slice(2, 8), 16) % 360} 70% 45%)` }}>{address.slice(2, 4).toUpperCase()}</span>
          <div className="min-w-0">
            <div className="text-xs text-[color:var(--muted)]">Statement for</div>
            <h1 className="num truncate text-xl !tracking-tight sm:text-2xl"><a className="hover:text-sky-600" target="_blank" href={`https://basescan.org/address/${address}`} title={address}>{short(address)}</a></h1>
          </div>
        </div>
        {setMethod && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {data && <Link href={`/ask?q=${encodeURIComponent(`Explain my statement for ${address}`)}`} className="btn-ghost border rule py-2">Ask about this wallet</Link>}
            {data && <DownloadPdf address={address} method={method} />}
            <div className="flex rounded-full bg-[var(--sunk)] p-1" title="Which lots a sale consumes first. Jurisdictions differ; you choose.">
              {['FIFO', 'LIFO', 'HIFO'].map(m => <button key={m} onClick={() => setMethod(m)} className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${m === method ? 'bg-[color:var(--ink)] text-white' : 'text-[color:var(--muted)] hover:text-[color:var(--ink)]'}`}>{m}</button>)}
            </div>
          </div>
        )}
      </div>
      <nav className="flex w-fit gap-1 rounded-full bg-[color:var(--panel)] p-1">
        {tabs.map(([l, h]) => <Link key={h} href={h} className={`rounded-full px-5 py-2 text-sm font-medium transition ${p === h ? 'bg-[color:var(--accent)] text-white' : 'text-[color:var(--muted)] hover:text-[color:var(--ink)]'}`}>{l}</Link>)}
      </nav>
      {cov && (
        <div className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs ${cov.mode === 'alchemy' ? 'w-fit bg-emerald-400/10 text-emerald-700' : 'bg-amber-400/10 text-amber-700'}`}>
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${cov.mode === 'alchemy' ? 'bg-emerald-400' : 'bg-amber-400'}`} /><span>
          {cov.mode === 'alchemy'
            ? <>Full history loaded · up to date</>
            : <><b>Partial history.</b> Older trades may be missing, so some sales can show as <Badge k="unmatched" />. Nothing is set to zero cost.</>}
        </span></div>
      )}
      {children}
    </div>
  )
}

export function Loading({ address }: { address: string }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-28 animate-pulse rounded-3xl bg-[color:var(--panel)]" />)}</div>
      <div className="flex items-center gap-3 rounded-[2rem] bg-[color:var(--panel)] p-6 text-sm text-[color:var(--muted)]">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[color:var(--accent)] border-t-transparent" />
        Building your statement from Base. The first time takes about 10 seconds.
      </div>
    </div>
  )
}

export function LoadError({ address, error, retry }: { address: string; error: any; retry?: () => void }) {
  return (
    <div className="card max-w-xl space-y-3">
      <div className="text-lg font-semibold">We couldn’t build this statement</div>
      <p className="text-sm text-[color:var(--muted)]">{String(error?.message ?? error)}</p>
      <div className="flex gap-2">{retry && <button onClick={retry} className="btn">Try again</button>}<Link href="/" className="btn-ghost border rule py-2">Use another wallet</Link></div>
    </div>
  )
}
