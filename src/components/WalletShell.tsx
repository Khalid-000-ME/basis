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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Statement for</div>
          <h1 className="num break-all !font-[family-name:var(--font-sans)] text-xl font-semibold tracking-normal sm:text-2xl"><a className="hover:underline" target="_blank" href={`https://basescan.org/address/${address}`}>{address}</a></h1>
        </div>
        {setMethod && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {data && <DownloadPdf address={address} method={method} />}
            <span className="text-[color:var(--muted)]" title="Which lots a sale consumes first. Jurisdictions differ; you choose.">Lot method</span>
            {['FIFO', 'LIFO', 'HIFO'].map(m => <button key={m} onClick={() => setMethod(m)} className={m === method ? 'btn py-1.5' : 'btn-ghost'}>{m}</button>)}
          </div>
        )}
      </div>
      <nav className="flex gap-1 border-b rule">
        {tabs.map(([l, h]) => <Link key={h} href={h} className={`-mb-px border-b-2 px-4 py-2 text-sm ${p === h ? 'border-[color:var(--ink)] font-semibold' : 'border-transparent text-[color:var(--muted)] hover:text-[color:var(--ink)]'}`}>{l}</Link>)}
      </nav>
      {cov && (
        <div className={`rounded-md border px-4 py-2 text-xs ${cov.mode === 'alchemy' ? 'rule text-[color:var(--muted)]' : 'border-amber-400 bg-amber-50 text-amber-900'}`}>
          {cov.mode === 'alchemy'
            ? <>History: complete ERC-20 record via {cov.provider}, through block {cov.to.toLocaleString()}.</>
            : <><b>Partial history.</b> Without a full-history provider we scan only tokens this wallet holds now ({Array.isArray(cov.scope) ? cov.scope.length : 0}), from block {cov.from.toLocaleString()} to {cov.to.toLocaleString()} ({cov.provider}). Earlier or fully-sold positions show up as <Badge k="unmatched" /> or untracked balance, never as zero cost.</>}
        </div>
      )}
      {children}
    </div>
  )
}

export function Loading({ address }: { address: string }) {
  return <div className="card space-y-2 text-sm text-[color:var(--muted)]"><div>Reconstructing {short(address)} from on-chain transfers…</div><div className="text-xs">First load scans the chain and prices each acquisition; later loads are cached and append-only.</div></div>
}
