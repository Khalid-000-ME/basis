import type { Movement, Confidence } from './types'

export const USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913'
export const ZERO = '0x0000000000000000000000000000000000000000'

/** One ERC-20 Transfer that touches the wallet. */
export type RawTransfer = {
  txHash: string; logIndex: number; block: number; timestamp: number
  token: string; from: string; to: string; value: bigint; decimals: number
}
/** USD per 1 whole token (10^decimals units) of `token` at `timestamp`, or null. B20: per RAW token. */
export type PriceAt = (token: string, block: number, timestamp: number) => Promise<{ usd: number; confidence: Confidence } | null>

const whole = (v: bigint, d: number) => Number(v) / 10 ** d

/**
 * PRD §3.3 — turn the wallet's transfers into priced B20 movements.
 * Works on NET flows per token per transaction, so router hops inside one tx cancel out.
 * Cost/proceeds is shared across several B20 legs of one tx pro-rata to their market value.
 */
export async function attribute(wallet: string, transfers: RawTransfer[], isB20: (t: string) => boolean,
  priceAt: PriceAt, multiplierAt: (token: string, ts: number) => number): Promise<Movement[]> {
  const w = wallet.toLowerCase()
  const byTx = new Map<string, RawTransfer[]>()
  for (const t of transfers) (byTx.get(t.txHash) ?? byTx.set(t.txHash, []).get(t.txHash)!).push(t)
  const out: Movement[] = []

  for (const [txHash, ts] of byTx) {
    const { block, timestamp } = ts[0]
    const net = new Map<string, { v: bigint; d: number; first: RawTransfer; fromZero: boolean; toZero: boolean }>()
    for (const t of ts) {
      const tok = t.token.toLowerCase()
      const sgn = t.to.toLowerCase() === w ? 1n : t.from.toLowerCase() === w ? -1n : 0n
      if (!sgn) continue
      const e = net.get(tok) ?? { v: 0n, d: t.decimals, first: t, fromZero: false, toZero: false }
      e.v += sgn * t.value
      if (sgn > 0n && t.from.toLowerCase() === ZERO) e.fromZero = true
      if (sgn < 0n && t.to.toLowerCase() === ZERO) e.toZero = true
      if (t.logIndex < e.first.logIndex) e.first = t
      net.set(tok, e)
    }
    const legs = [...net.entries()].filter(([, e]) => e.v !== 0n)
    const b20In = legs.filter(([t, e]) => isB20(t) && e.v > 0n)
    const b20Out = legs.filter(([t, e]) => isB20(t) && e.v < 0n)
    const usdcOut = legs.filter(([t, e]) => t === USDC && e.v < 0n).reduce((s, [, e]) => s - whole(e.v, 6), 0)
    const usdcIn = legs.filter(([t, e]) => t === USDC && e.v > 0n).reduce((s, [, e]) => s + whole(e.v, 6), 0)

    // market value of every leg at this block (used for pro-rata sharing and for SWAP_OTHER)
    const mkt = new Map<string, { usd: number; confidence: Confidence } | null>()
    for (const [t, e] of legs) {
      if (t === USDC) { mkt.set(t, { usd: Math.abs(whole(e.v, 6)), confidence: 'high' }); continue }
      const p = await priceAt(t, block, timestamp)
      mkt.set(t, p ? { usd: p.usd * Math.abs(whole(e.v, e.d)), confidence: p.confidence } : null)
    }
    const share = (side: [string, { v: bigint }][], tok: string) => {
      const vals = side.map(([t]) => mkt.get(t)?.usd ?? null)
      if (vals.some(v => v == null)) return 1 / side.length
      const tot = vals.reduce((s, v) => s! + v!, 0)!
      return tot > 0 ? mkt.get(tok)!.usd / tot : 1 / side.length
    }
    const otherOut = legs.filter(([t, e]) => e.v < 0n && t !== USDC && !b20In.some(([x]) => x === t))
    const otherIn = legs.filter(([t, e]) => e.v > 0n && t !== USDC && !b20Out.some(([x]) => x === t))
    const sumMkt = (side: typeof legs) => side.every(([t]) => mkt.get(t)) ? { usd: side.reduce((s, [t]) => s + mkt.get(t)!.usd, 0), conf: side.some(([t]) => mkt.get(t)!.confidence !== 'high') ? 'medium' as const : 'medium' as const } : null

    for (const [tok, e] of b20In) {
      const base = { id: `${txHash}:${e.first.logIndex}`, token: tok, txHash, block, timestamp, direction: 'in' as const, raw: e.v, multiplier: multiplierAt(tok, timestamp) }
      const k = share(b20In, tok), m = mkt.get(tok)
      if (usdcOut > 0) out.push({ ...base, usd: usdcOut * k, source: 'SWAP_USDC', confidence: 'high' })
      else if (otherOut.length && sumMkt(otherOut)) out.push({ ...base, usd: sumMkt(otherOut)!.usd * k, source: 'SWAP_OTHER', confidence: 'medium', note: `paid in ${otherOut.length} other asset(s), priced at the time` })
      else if (e.fromZero) out.push({ ...base, usd: m?.usd ?? null, source: 'MINT', confidence: m ? 'medium' : 'assumed', note: 'minted by the issuer — priced at NAV/market at that block' })
      else out.push({ ...base, usd: m?.usd ?? null, source: 'TRANSFER_IN', confidence: 'assumed',
        note: m ? 'Bare transfer in — real cost unknowable from chain data. Valued at market price; confirm or override.' : 'Bare transfer in with no price available — cost unknown. Please enter it.' })
    }
    for (const [tok, e] of b20Out) {
      const raw = -e.v
      const base = { id: `${txHash}:${e.first.logIndex}`, token: tok, txHash, block, timestamp, direction: 'out' as const, raw, multiplier: multiplierAt(tok, timestamp) }
      const k = share(b20Out, tok), m = mkt.get(tok)
      if (usdcIn > 0) out.push({ ...base, usd: usdcIn * k, source: 'SALE_USDC', confidence: 'high' })
      else if (otherIn.length && sumMkt(otherIn)) out.push({ ...base, usd: sumMkt(otherIn)!.usd * k, source: 'SWAP_OTHER', confidence: 'medium', note: `received ${otherIn.length} other asset(s), priced at the time` })
      else if (e.toZero) out.push({ ...base, usd: m?.usd ?? null, source: 'BURN', confidence: m ? 'medium' : 'assumed', note: 'redeemed/burned — priced at NAV/market' })
      else out.push({ ...base, usd: m?.usd ?? null, source: 'TRANSFER_OUT', confidence: 'assumed', note: 'Sent to another address — treated as a move, not a sale. Lots leave this wallet; no gain is realised.' })
    }
  }
  return out
}
