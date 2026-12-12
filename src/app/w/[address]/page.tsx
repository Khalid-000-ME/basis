'use client'
import { use } from 'react'
import Link from 'next/link'
import { useStatement } from '@/components/useStatement'
import { WalletShell, Loading } from '@/components/WalletShell'
import { Badge, Stat, usd, signed, num, tone, date, rawFmt } from '@/components/ui'

export default function Holdings({ params }: { params: Promise<{ address: string }> }) {
  const { address } = use(params)
  const s = useStatement(address)
  const d = s.data
  if (s.error) return <WalletShell address={address} data={null}><p className="text-[color:var(--bad)]">Couldn’t build the statement: {String(s.error.message)}</p></WalletShell>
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
        <Stat label="Value (priced positions)" value={usd(total)} sub={`${priced.length} of ${pos.length} positions have a price`} />
        <Stat label="Unrealised" value={<span className={tone(unreal)}>{signed(unreal)}</span>} sub="on lots with a known cost" />
        <Stat label="Realised" value={<span className={tone(realised)}>{signed(realised)}</span>} sub={<Link className="underline" href={`/w/${address}/tax`}>{s.method} · see disposals</Link>} />
        <Stat label="Needs your input" value={flagged} sub={flagged ? <Link className="underline" href={`/w/${address}/lots`}>review assumed costs</Link> : 'nothing assumed'} />
      </section>

      {!pos.length && <p className="card text-[color:var(--muted)]">This wallet holds no tokenized stocks{d.disposals.length ? ', but it did in the past. See Realised & tax.' : '.'}</p>}

      {pos.length > 0 && (
        <div className="overflow-x-auto rounded-[2rem] bg-[color:var(--panel)] p-2">
          <table className="w-full min-w-[880px]">
            <thead><tr>
              <th className="th">Position</th><th className="th text-right">Shares</th><th className="th text-right">Value</th><th className="th">Price</th>
              <th className="th text-right">Cost</th><th className="th text-right">Unrealised</th><th className="th">Flags</th>
            </tr></thead>
            <tbody>{pos.map(p => (
              <tr key={p.token}>
                <td className="td"><div className="flex items-center gap-2">{p.icon && <img src={p.icon} alt="" className="h-9 w-9 rounded-full bg-white" />}<div><b className="font-semibold">{p.symbol}</b><div className="text-xs text-[color:var(--muted)]">{p.name}</div></div></div></td>
                <td className="td num text-right">{num(p.shares)}<div className="text-[11px] text-[color:var(--muted)]">{rawFmt(p.raw)} raw{p.hasAction ? ` × ${num(p.multiplier, 6)}` : ''}</div></td>
                <td className="td num text-right">{p.value == null ? <span className="text-[color:var(--muted)]">withheld</span> : usd(p.value)}</td>
                <td className="td"><Badge k={p.price.state} title={p.price.note} />{p.price.usdPerRaw != null && <div className="num mt-1 text-[11px] text-[color:var(--muted)]">{usd(p.price.usdPerRaw)}/token{p.hasAction ? ` · ${usd(p.price.usdPerRaw / p.multiplier)}/share` : ''}</div>}</td>
                <td className="td num text-right">{usd(p.costUsd)}</td>
                <td className={`td num text-right ${tone(p.unrealisedUsd)}`}>{signed(p.unrealisedUsd)}{p.unrealisedUsd != null && p.costUsd ? <div className="text-[11px]">{((p.unrealisedUsd / p.costUsd) * 100).toFixed(2)}%</div> : null}</td>
                <td className="td space-y-1 text-xs">
                  {p.actions.map((a: any) => <div key={a.block}><Link href={`/actions#${p.symbol}`}><Badge k={a.kind} /></Link> <span className="text-[color:var(--muted)]">{a.effectiveAt ? date(a.effectiveAt) : ''}</span></div>)}
                  {p.hasAction && !p.actions.length && <div><Badge k="PRE_INDEX" title="multiplier ≠ 1; no change event found on-chain" /></div>}
                  {p.assumedLots > 0 && <div><Badge k="assumed" /> {p.assumedLots} lot(s)</div>}
                  {BigInt(p.untrackedRaw) > 0n && <div><Badge k="unmatched" title="held now, but no acquisition visible in indexed history" /> {rawFmt(p.untrackedRaw)} raw no basis</div>}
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
              <div className="eyebrow">What a share-counting tracker shows for {p.symbol}</div>
              <div className={`num mt-1 text-3xl font-semibold text-[color:var(--bad)]`}>{signed(naiveGain)}</div>
              <div className="num text-xs text-[color:var(--muted)]">{num(p.shares)} shares × {usd(p.price.usdPerRaw)} per-token price</div>
            </div>
            <div className="relative overflow-hidden rounded-[2rem] bg-[color:var(--accent)] p-6 text-white">
              <div className="pointer-events-none absolute -bottom-20 -right-12 h-52 w-52 rounded-full border-[30px] border-white/10" />
              <div className="eyebrow !text-white/70">What actually happened</div>
              <div className="num mt-1 text-3xl font-medium">{signed(p.unrealisedUsd)}</div>
              <div className="text-xs text-white/75">Raw balance unchanged by the multiplier ×{num(p.multiplier, 6)}. The corporate action is not profit.</div>
            </div>
          </div>
        )
      })}
      <p className="text-xs text-[color:var(--muted)]">Values use raw balance × per-token price; share counts are raw × today’s multiplier. A price is <Badge k="FEED" /> if the Chainlink NAV feed updated in the last hour, otherwise <Badge k="POOL" /> (deepest DEX pool ≥ $1k liquidity), otherwise <Badge k="NO_PRICE" /> and the dollar figure is withheld.</p>
    </WalletShell>
  )
}
