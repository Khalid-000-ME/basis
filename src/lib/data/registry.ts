import 'server-only'
import { parseAbi, type Address } from 'viem'
import { cached } from './db'
import { client } from './rpc'

export type Token = { address: string; symbol: string; name: string; decimals: number; icon?: string; apiMultiplier: number; navFeed: string | null; firstMint?: string }

const UA = { headers: { 'user-agent': 'basis-app', accept: 'application/json' } }

/** All tokenized stocks from Coinbase (paginated) merged with the NAV feed list. Cached 6h. */
export function tokens(): Promise<Token[]> {
  return cached('registry:v1', 6 * 3600_000, async () => {
    const all: any[] = []
    let page: string | undefined
    do {
      const r = await fetch(`https://api.coinbase.com/v1/tokenized-stocks${page ? `?page_token=${encodeURIComponent(page)}` : ''}`, UA)
      if (!r.ok) throw new Error(`coinbase ${r.status}`)
      const j = await r.json(); all.push(...j.tokens); page = j.next_page_token || undefined
    } while (page)
    const f = await (await fetch('https://api.coinbase.com/v1/tokenized-stocks/nav-feeds', UA)).json()
    const feeds = new Map<string, string>((f.nav_feeds ?? []).map((x: any) => [x.contract_address.toLowerCase(), x.nav_feed_address]))
    return all.map(t => ({
      address: t.contract_address.toLowerCase(), symbol: t.symbol, name: t.name, decimals: t.decimals, icon: t.icon_url,
      apiMultiplier: Number(t.multiplier), navFeed: feeds.get(t.contract_address.toLowerCase()) ?? null, firstMint: t.first_mint_date,
    }))
  })
}
export async function tokenMap() { return new Map((await tokens()).map(t => [t.address, t])) }

const tokAbi = parseAbi(['function uiMultiplier() view returns (uint256)', 'function balanceOf(address) view returns (uint256)'])
const feedAbi = parseAbi(['function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)'])

/** Live on-chain uiMultiplier() for every token (multicall). Falls back to the API value per token. */
export function multipliers(): Promise<Record<string, number>> {
  return cached('mult:v1', 10 * 60_000, async () => {
    const ts = await tokens()
    const res = await client.multicall({ contracts: ts.map(t => ({ address: t.address as Address, abi: tokAbi, functionName: 'uiMultiplier' as const })), allowFailure: true })
    return Object.fromEntries(ts.map((t, i) => [t.address, res[i].status === 'success' ? Number(res[i].result as bigint) / 1e18 : t.apiMultiplier]))
  })
}

/** Raw balances of `wallet` across all tokens. */
export async function balances(wallet: string): Promise<Record<string, string>> {
  const ts = await tokens()
  const res = await client.multicall({ contracts: ts.map(t => ({ address: t.address as Address, abi: tokAbi, functionName: 'balanceOf' as const, args: [wallet as Address] })), allowFailure: true })
  const out: Record<string, string> = {}
  ts.forEach((t, i) => { if (res[i].status === 'success' && (res[i].result as bigint) > 0n) out[t.address] = (res[i].result as bigint).toString() })
  return out
}

/** Chainlink NAV feeds (USD per RAW token, 8 dp). */
export function feedPrices(): Promise<Record<string, { usdPerRaw: number; updatedAt: number }>> {
  return cached('feeds:v1', 60_000, async () => {
    const ts = (await tokens()).filter(t => t.navFeed)
    const res = await client.multicall({ contracts: ts.map(t => ({ address: t.navFeed as Address, abi: feedAbi, functionName: 'latestRoundData' as const })), allowFailure: true })
    const out: Record<string, { usdPerRaw: number; updatedAt: number }> = {}
    ts.forEach((t, i) => { const r = res[i]; if (r.status === 'success') { const v = r.result as readonly bigint[]; out[t.address] = { usdPerRaw: Number(v[1]) / 1e8, updatedAt: Number(v[3]) } } })
    return out
  })
}
