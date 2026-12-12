import 'server-only'
import { cached, db } from './db'
import { USDC } from '../engine/attribution'
import type { Confidence } from '../engine/types'

const UA = { headers: { 'user-agent': 'basis-app', accept: 'application/json' } }
export const WETH = '0x4200000000000000000000000000000000000006'

type Pair = { pairAddress: string; priceUsd: string; liquidity?: { usd?: number }; volume?: { h24?: number }; baseToken: { address: string }; quoteToken: { address: string } }

/** Deepest pool for each token (DexScreener, 30 per call). Spot is USD per 1 whole token = per RAW token for B20. */
export function poolSpots(addrs: string[]): Promise<Record<string, { usdPerRaw: number; pool: string; liquidityUsd: number }>> {
  const key = 'spots:' + [...addrs].sort().join(',').slice(0, 2000) + addrs.length
  return cached(key, 5 * 60_000, async () => {
    const out: Record<string, { usdPerRaw: number; pool: string; liquidityUsd: number }> = {}
    for (let i = 0; i < addrs.length; i += 30) {
      const r = await fetch(`https://api.dexscreener.com/tokens/v1/base/${addrs.slice(i, i + 30).join(',')}`, UA)
      if (!r.ok) continue
      const pairs: Pair[] = await r.json()
      for (const p of pairs) {
        const a = p.baseToken.address.toLowerCase()
        if (!addrs.includes(a)) continue
        const liq = p.liquidity?.usd ?? 0
        if (liq < 1000) continue // dust pools are not a price
        if (!out[a] || liq > out[a].liquidityUsd) out[a] = { usdPerRaw: Number(p.priceUsd), pool: p.pairAddress, liquidityUsd: liq }
      }
    }
    return out
  })
}

// GeckoTerminal: ~30 req/min unauthenticated. Serialise.
let gate: Promise<unknown> = Promise.resolve()
function gt(url: string): Promise<any> {
  const p = gate.then(async () => {
    for (let i = 0; i < 4; i++) {
      const r = await fetch(url, UA)
      if (r.status === 429) { await new Promise(s => setTimeout(s, 2500 * (i + 1))); continue }
      return r.ok ? r.json() : null
    }
    return null
  })
  gate = p.catch(() => {}).then(() => new Promise(s => setTimeout(s, 2100)))
  return p
}

/** Daily USD closes for a token's deepest pool, stored permanently (history is immutable). */
async function dailyCloses(token: string): Promise<Map<number, number>> {
  const rows = db.prepare('SELECT day, usd FROM price_day WHERE token = ?').all(token) as { day: number; usd: number }[]
  const have = new Map(rows.map(r => [r.day, r.usd]))
  const today = Math.floor(Date.now() / 86400_000) * 86400
  if (have.size && [...have.keys()].some(d => d >= today - 86400)) return have
  return cached(`gtday:${token}`, 3600_000, async () => {
    const spot = (await poolSpots([token]))[token]
    if (!spot) return [] as [number, number][]
    const j = await gt(`https://api.geckoterminal.com/api/v2/networks/base/pools/${spot.pool}/ohlcv/day?limit=1000&currency=usd&token=${token}`)
    const list: number[][] = j?.data?.attributes?.ohlcv_list ?? []
    const ins = db.prepare('INSERT OR REPLACE INTO price_day (token, day, usd) VALUES (?, ?, ?)')
    for (const c of list) if (c[0] < today) ins.run(token, c[0], c[4])
    return list.map(c => [c[0], c[4]] as [number, number])
  }).then(l => { for (const [d, u] of l) have.set(d, u); return have })
}

/** USD per 1 whole token at a past time. USDC = 1. Otherwise the pool's daily close for that UTC day. */
export async function priceAt(token: string, _block: number, ts: number): Promise<{ usd: number; confidence: Confidence } | null> {
  if (token === USDC) return { usd: 1, confidence: 'high' }
  const closes = await dailyCloses(token)
  const day = Math.floor(ts / 86400) * 86400
  for (let d = day; d >= day - 3 * 86400; d -= 86400) if (closes.has(d)) return { usd: closes.get(d)!, confidence: 'medium' }
  if (Date.now() / 1000 - ts < 2 * 86400) { const s = (await poolSpots([token]))[token]; if (s) return { usd: s.usdPerRaw, confidence: 'medium' } }
  return null
}
