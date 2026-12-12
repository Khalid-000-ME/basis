import { describe, it, expect } from 'vitest'
import { usdValue, shares, pickPrice } from '@/lib/engine/valuation'

describe('valuation', () => {
  it('usdValue uses RAW balance, not shares', () => {
    const raw = 100000000n, feed = 724.431366, m = 8
    expect(usdValue(raw, feed)).toBeCloseTo(724.43, 2)
    expect(shares(raw, m) * feed).toBeCloseTo(8 * 724.43, 1) // the 8× bug
    expect(usdValue(raw, feed)).not.toBeCloseTo(shares(raw, m) * feed, 0)
  })
  it('stale feed (>3600s) falls back to POOL with badge', () => {
    const now = 10_000
    const p = pickPrice({ usdPerRaw: 100, updatedAt: now - 3601 }, { usdPerRaw: 101 }, now)
    expect(p.state).toBe('POOL'); expect(p.usdPerRaw).toBe(101)
    expect(pickPrice({ usdPerRaw: 100, updatedAt: now - 3600 }, { usdPerRaw: 101 }, now).state).toBe('FEED')
  })
  it('token with no feed renders NO PRICE, shares only', () => {
    const p = pickPrice(null, null)
    expect(p.state).toBe('NO_PRICE'); expect(p.usdPerRaw).toBeNull()
  })
})
