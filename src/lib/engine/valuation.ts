// PRD §3.6. NAV feeds are priced PER RAW TOKEN, so USD value = raw × price and needs no multiplier.
export const FEED_MAX_AGE_S = 3600
export type PriceState = 'FEED' | 'POOL' | 'NO_PRICE'
export type Price = { state: PriceState; usdPerRaw: number | null; updatedAt?: number; note?: string }

export const shares = (raw: bigint, multiplier: number) => Number(raw) / 1e8 * multiplier
/** USD of a raw amount given USD per 1e8 raw. Uses RAW, never shares. */
export const usdValue = (raw: bigint, usdPerRaw: number) => Number(raw) / 1e8 * usdPerRaw
export const costPerShare = (costUsd: number, rawAmount: bigint, multiplier: number) => costUsd / shares(rawAmount, multiplier)

/** Feed if fresh, else pool, else nothing. The badge travels with the number. */
export function pickPrice(
  feed: { usdPerRaw: number; updatedAt: number } | null,
  pool: { usdPerRaw: number } | null,
  now = Math.floor(Date.now() / 1000),
): Price {
  if (feed && now - feed.updatedAt <= FEED_MAX_AGE_S) return { state: 'FEED', usdPerRaw: feed.usdPerRaw, updatedAt: feed.updatedAt }
  if (pool) return { state: 'POOL', usdPerRaw: pool.usdPerRaw, note: feed ? `feed is ${Math.round((now - feed.updatedAt) / 60)} min old` : undefined }
  return { state: 'NO_PRICE', usdPerRaw: null }
}

/** What a share-counting tracker reports: it multiplies today's SHARE count by the per-RAW price. */
export const naiveTrackerValue = (raw: bigint, multiplier: number, usdPerRaw: number) => shares(raw, multiplier) * usdPerRaw
