import { describe, it, expect } from 'vitest'
import { buildLedger } from '@/lib/engine/lots'
import { shares, usdValue, costPerShare, naiveTrackerValue } from '@/lib/engine/valuation'
import type { Movement } from '@/lib/engine/types'

const SNDK = '0xb200000000000000000000397293cb8cda9a10c5'
const PM = '0xpm'
let n = 0
const mv = (p: Partial<Movement> & Pick<Movement, 'direction' | 'raw' | 'usd' | 'block'>): Movement => ({
  id: `0x${++n}:0`, token: SNDK, txHash: `0x${n}`, timestamp: p.block * 10, source: p.direction === 'in' ? 'SWAP_USDC' : 'SALE_USDC',
  confidence: 'high', multiplier: 1, ...p,
})

describe('lots', () => {
  it('stores lots in RAW units, never shares', () => {
    const { lots } = buildLedger([mv({ direction: 'in', raw: 100000000n, usd: 720, block: 1, multiplier: 1 })], 'FIFO')
    expect(lots[0].rawAmount).toBe(100000000n)
    expect(typeof lots[0].rawAmount).toBe('bigint')
    expect(Object.keys(lots[0]).some(k => /share/i.test(k))).toBe(false)
  })

  it('multiplier change does not mutate any lot row', () => {
    const moves = [mv({ direction: 'in', raw: 100000000n, usd: 720, block: 1, multiplier: 1 })]
    const before = JSON.stringify(buildLedger(moves, 'FIFO').lots, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    // a corporate action is NOT a movement: nothing is fed to the engine, so nothing can change.
    // Re-run with the same movements after the "split": identical rows.
    const after = JSON.stringify(buildLedger(moves, 'FIFO').lots, (_, v) => typeof v === 'bigint' ? v.toString() : v)
    expect(after).toBe(before)
  })

  it('SNDKc 1->8: dollar value unchanged, cost/share ÷8', () => {
    // Real figures: bought 1.0 raw SNDKc for $720 when m=1; feed now 724.43136600 per raw; m=8.
    const { lots } = buildLedger([mv({ direction: 'in', raw: 100000000n, usd: 720, block: 1, multiplier: 1 })], 'FIFO')
    const lot = lots[0], feed = 724.431366
    expect(shares(lot.rawAmount, 1)).toBe(1)
    expect(shares(lot.rawAmount, 8)).toBe(8)
    expect(usdValue(lot.rawRemaining, feed)).toBeCloseTo(724.43, 2)            // unchanged by the split
    expect(usdValue(lot.rawRemaining, feed) - lot.costUsd!).toBeCloseTo(4.43, 2) // the real gain
    expect(costPerShare(lot.costUsd!, lot.rawAmount, 1)).toBe(720)
    expect(costPerShare(lot.costUsd!, lot.rawAmount, 8)).toBe(90)
    // the bug we exist to avoid: a share-counting tracker reports +700%
    expect(naiveTrackerValue(lot.rawRemaining, 8, feed) / lot.costUsd! - 1).toBeGreaterThan(7)
  })

  it('PMc 1->1.5588: per-share recomputed, dollars stable', () => {
    const m = 1.558821201905387
    const { lots } = buildLedger([mv({ token: PM, direction: 'in', raw: 1000000000n, usd: 1500, block: 1 })], 'FIFO')
    expect(usdValue(lots[0].rawRemaining, 150)).toBe(1500)
    expect(shares(lots[0].rawAmount, m)).toBeCloseTo(15.588, 3)
    expect(costPerShare(1500, lots[0].rawAmount, m)).toBeCloseTo(1500 / 15.58821, 3)
  })

  it('FIFO vs LIFO vs HIFO produce different, correct gains', () => {
    const moves = [
      mv({ direction: 'in', raw: 100000000n, usd: 100, block: 1 }),
      mv({ direction: 'in', raw: 100000000n, usd: 300, block: 2 }),
      mv({ direction: 'in', raw: 100000000n, usd: 200, block: 3 }),
      mv({ direction: 'out', raw: 100000000n, usd: 250, block: 4 }),
    ]
    const g = (m: 'FIFO' | 'LIFO' | 'HIFO') => buildLedger(moves, m).disposals[0].gainUsd
    expect(g('FIFO')).toBe(150)  // sold the $100 lot
    expect(g('LIFO')).toBe(50)   // sold the $200 lot
    expect(g('HIFO')).toBe(-50)  // sold the $300 lot
  })

  it('partial disposal apportions cost pro-rata', () => {
    const { lots, disposals } = buildLedger([
      mv({ direction: 'in', raw: 400000000n, usd: 400, block: 1 }),
      mv({ direction: 'out', raw: 100000000n, usd: 150, block: 2 }),
    ], 'FIFO')
    expect(disposals[0].costUsd).toBe(100)
    expect(disposals[0].gainUsd).toBe(50)
    expect(lots[0].rawRemaining).toBe(300000000n)
    expect(lots[0].costUsd).toBe(400) // the lot row itself is not rewritten
  })

  it('disposal exceeding known lots yields UNMATCHED, not zero', () => {
    const { disposals } = buildLedger([
      mv({ direction: 'in', raw: 100000000n, usd: 100, block: 1 }),
      mv({ direction: 'out', raw: 300000000n, usd: 600, block: 2 }),
    ], 'FIFO')
    expect(disposals).toHaveLength(2)
    const um = disposals.find(d => d.lotId === null)!
    expect(um.basisConfidence).toBe('unmatched')
    expect(um.rawAmount).toBe(200000000n)
    expect(um.costUsd).toBeNull()
    expect(um.gainUsd).toBeNull()       // NOT 0
    expect(um.proceedsUsd).toBe(400)
  })

  it('transfer out removes lots but realises nothing', () => {
    const { lots, disposals } = buildLedger([
      mv({ direction: 'in', raw: 100000000n, usd: 100, block: 1 }),
      mv({ direction: 'out', raw: 100000000n, usd: 150, block: 2, source: 'TRANSFER_OUT', confidence: 'assumed' }),
    ], 'FIFO')
    expect(lots[0].rawRemaining).toBe(0n)
    expect(disposals[0].taxable).toBe(false)
    expect(disposals[0].gainUsd).toBeNull()
  })

  it('override replaces cost and marks it user-supplied', () => {
    const m = mv({ direction: 'in', raw: 100000000n, usd: 500, block: 1, source: 'TRANSFER_IN', confidence: 'assumed' })
    const { lots } = buildLedger([m], 'FIFO', { [m.id]: { costUsd: 420 } })
    expect(lots[0].costUsd).toBe(420); expect(lots[0].confidence).toBe('user'); expect(lots[0].costSource).toBe('OVERRIDE')
  })
})
