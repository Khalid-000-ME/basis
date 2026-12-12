'use client'
import { use } from 'react'
import Link from 'next/link'
import { useStatement } from '@/components/useStatement'
import { WalletShell, Loading, LoadError } from '@/components/WalletShell'
import { Badge, Stat, usd, signed, num, tone, date, rawFmt } from '@/components/ui'

export default function Holdings({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params)
  const s = useStatement(address)
  const d = s.data
  if (s.error) return <WalletShell address={address} data={null}><LoadError address={address} error={s.error} retry={() => s.refetch()} /></WalletShell>
  if (!d) return <WalletShell address={address} data={null}><Loading address={address} /></WalletShell>

  const pos: any[] = d.positions
  const priced = pos.filter(p => p.value != null)
  const total = priced.reduce((x, p) => x + p.value, 0)
  const unreal = pos.reduce((x, p) => x + (p.unrealisedUsd ?? 0), 0)
  const realised = d.disposals.filter((x: any) => x.taxable && x.gainUsd != null).reduce((a: number, x: any) => a + x.gainUsd, 0)
  const flagged = pos.filter(p => p.assumedLots || BigInt(p.untrackedRaw) > 0n).length

  return (
    <WalletShell address={address} data={d} method={s.method} setMethod={s.setMethod}>
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Worth today" value={usd(total)} sub={priced.length === pos.length ? `${pos.length} stock${pos.length === 1 ? '' : 's'}` : `${priced.length} of ${pos.length} stocks have a price`} />
        <Stat label="Profit / loss (held)" value={<span className={tone(unreal)}>{signed(unreal)}</span>} sub="on what you still hold" />
        <Stat label="Realised" value={<span className={tone(realised)}>{signed(realised)}</span>} sub={<Link className="underline" href={`/w/${address}/tax`}>from sales · see details</Link>} />
        <Stat label="Needs your input" value={flagged} sub={flagged ? <Link className="underline" href={`/w/${address}/lots`}>add what you paid</Link> : 'all good'} />
      </section>

      {flagged > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-amber-400/15 px-5 py-4">
          <span className="text-sm"><b>{flagged} position{flagged === 1 ? '' : 's'}</b> arrived without a price we could see, so the profit shown is an estimate.</span>
          <Link href={`/w/${address}/lots`} className="btn">Add what you paid</Link>
        </div>
      )}
      {!pos.length && (
        <div className="card space-y-3">
          <div className="text-lg font-semibold">No tokenized stocks in this wallet right now</div>
          <p className="text-sm text-[color:var(--muted)]">{d.disposals.length ? 'It held some before. Your past sales and gains are under Realised & tax.' : 'Basis covers the tokenized stocks listed by Coinbase on Base. Check the address, or try another wallet.'}</p>
          <div className="flex gap-2">{d.disposals.length > 0 && <Link href={`/w/${address}/tax`} className="btn">See realised gains</Link>}<Link href="/" className="btn-ghost border rule py-2">Use another wallet</Link></div>
        </div>
      )}

      {pos.length > 0 && (
        <div className="overflow-x-auto rounded-[2rem] bg-[color:var(--panel)] p-2">
          <table className="w-full min-w-[880px]">
            <thead><tr>
              <th className="th">Stock</th><th className="th text-right">Shares</th><th className="th text-right">Worth</th><th className="th">Price</th>
              <th className="th text-right">You paid</th><th className="th text-right">Profit / loss</th><th className="th">Notes</th>
            </tr></thead>
            <tbody>{pos.map(p => (
              <tr key={p.token}>
                <td className="td"><div className="flex items-center gap-2">{p.icon && <img src={p.icon} alt="" className="h-9 w-9 rounded-full bg-white" />}<div><b className="font-semibold">{p.symbol}</b><div className="text-xs text-[color:var(--muted)]">{p.name}</div></div></div></td>
                <td className="td num text-right">{num(p.shares)}{p.hasAction && <div className="text-[11px] text-[color:var(--muted)]">{rawFmt(p.raw)} tokens × {num(p.multiplier, 4)}</div>}</td>
                <td className="td num text-right">{p.value == null ? <span className="text-[color:var(--muted)]">no price</span> : usd(p.value)}</td>
                <td className="td"><Badge k={p.price.state} title={p.price.note} />{p.price.usdPerRaw != null && <div className="num mt-1 text-[11px] text-[color:var(--muted)]">{usd(p.price.usdPerRaw)}/token{p.hasAction ? ` · ${usd(p.price.usdPerRaw / p.multiplier)}/share` : ''}</div>}</td>
                <td className="td num text-right">{usd(p.costUsd)}</td>
                <td className={`td num text-right ${tone(p.unrealisedUsd)}`}>{signed(p.unrealisedUsd)}{p.unrealisedUsd != null && p.costUsd ? <div className="text-[11px]">{((p.unrealisedUsd / p.costUsd) * 100).toFixed(2)}%</div> : null}</td>
                <td className="td space-y-1 text-xs">
                  {p.actions.map((a: any) => <div key={a.block}><Link href={`/actions#${p.symbol}`}><Badge k={a.kind} /></Link> <span className="text-[color:var(--muted)]">{a.effectiveAt ? date(a.effectiveAt) : ''}</span></div>)}
                  {p.hasAction && !p.actions.length && <div><Badge k="PRE_INDEX" title="multiplier ≠ 1; no change event found on-chain" /></div>}
                  {p.assumedLots > 0 && <div><Link href={`/w/${address}/lots`}><Badge k="assumed" /></Link> {p.assumedLots} purchase{p.assumedLots === 1 ? '' : 's'}</div>}
                  {BigInt(p.untrackedRaw) > 0n && <div><Badge k="unmatched" title="held now, but we can’t see how it arrived" /> {rawFmt(p.untrackedRaw)} tokens, cost unknown</div>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      {pos.filter(p => p.naive && p.costUsd && Math.abs(p.multiplier - 1) > 0.01).map(p => {
        const naiveGain = p.naive.value * (Number(p.costedRaw) / Number(p.raw || 1)) - p.costUsd
        return (
          <div key={p.token} className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[2rem] bg-red-400/10 p-6">
              <div className="eyebrow">What other trackers would show for {p.symbol}</div>
              <div className={`num mt-1 text-3xl font-semibold text-[color:var(--bad)]`}>{signed(naiveGain)}</div>
              <div className="num text-xs text-[color:var(--muted)]">they count all {num(p.shares, 2)} shares at the per-token price</div>
            </div>
            <div className="relative overflow-hidden rounded-[2rem] bg-[color:var(--accent)] p-6 text-white">
              <div className="pointer-events-none absolute -bottom-20 -right-12 h-52 w-52 rounded-full border-[30px] border-white/10" />
              <div className="eyebrow !text-white/70">Your real result</div>
              <div className="num mt-1 text-3xl font-medium">{signed(p.unrealisedUsd)}</div>
              <div className="text-xs text-white/75">The split changed your share count, not your money. You hold the same tokens you bought.</div>
            </div>
          </div>
        )
      })}
      <details className="text-sm text-[color:var(--muted)]">
        <summary className="cursor-pointer select-none hover:text-[color:var(--ink)]">Where do these prices come from?</summary>
        <p className="mt-2 max-w-2xl"><Badge k="FEED" /> is the official price feed for that stock. <Badge k="POOL" /> is the latest trading price on Base when the feed is stale. <Badge k="NO_PRICE" /> means we couldn’t find a reliable price, so we don’t show a dollar value rather than guess.</p>
      </details>
    </WalletShell>
  )
}
