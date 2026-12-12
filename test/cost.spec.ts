import { describe, it, expect } from 'vitest'
import { attribute, USDC, ZERO, type RawTransfer } from '@/lib/engine/attribution'

const W = '0x00000000000000000000000000000000000000aa', R = '0x00000000000000000000000000000000000000bb'
const A = '0xb200000000000000000000c2e324d24d7eecd1fb', N = '0xb20000000000000000000078ee7ce2fe4908108c'
const WETH = '0x4200000000000000000000000000000000000006'
const isB20 = (t: string) => t.startsWith('0xb2')
const prices: Record<string, number> = { [A]: 349, [N]: 132, [WETH]: 3000 }
const priceAt = async (t: string) => prices[t] ? { usd: prices[t], confidence: 'medium' as const } : null
const mult = () => 1
let li = 0
const tr = (tx: string, token: string, from: string, to: string, value: bigint, decimals = 8): RawTransfer =>
  ({ txHash: tx, logIndex: li++, block: 100, timestamp: 1000, token, from, to, value, decimals })

describe('cost attribution', () => {
  it('same-tx USDC outflow is attributed as cost', async () => {
    const m = await attribute(W, [tr('0x1', USDC, W, R, 350_120000n, 6), tr('0x1', A, R, W, 100000000n)], isB20, priceAt, mult)
    expect(m).toHaveLength(1)
    expect(m[0]).toMatchObject({ direction: 'in', source: 'SWAP_USDC', confidence: 'high', raw: 100000000n })
    expect(m[0].usd).toBeCloseTo(350.12, 6)
  })

  it('bare inbound transfer is marked UNKNOWN, not priced silently', async () => {
    const m = await attribute(W, [tr('0x2', A, R, W, 100000000n)], isB20, priceAt, mult)
    expect(m[0].source).toBe('TRANSFER_IN')
    expect(m[0].confidence).toBe('assumed')       // shown as UNKNOWN basis in the UI and CSV
    expect(m[0].note).toMatch(/unknowable/)
  })

  it('bare inbound with no price has null cost, not 0', async () => {
    const m = await attribute(W, [tr('0x3', '0xb2ffff', R, W, 100000000n)], isB20, priceAt, mult)
    expect(m[0].usd).toBeNull()
  })

  it('WETH-paid buy is SWAP_OTHER at market', async () => {
    const m = await attribute(W, [tr('0x4', WETH, W, R, 10n ** 17n, 18), tr('0x4', A, R, W, 100000000n)], isB20, priceAt, mult)
    expect(m[0]).toMatchObject({ source: 'SWAP_OTHER', confidence: 'medium' })
    expect(m[0].usd).toBeCloseTo(300, 6)
  })

  it('stock→stock rotation: disposal of A and acquisition of B in one tx', async () => {
    const m = await attribute(W, [tr('0x5', A, W, R, 100000000n), tr('0x5', N, R, W, 262000000n)], isB20, priceAt, mult)
    const out = m.find(x => x.direction === 'out')!, inn = m.find(x => x.direction === 'in')!
    expect(out.source).toBe('SWAP_OTHER'); expect(out.usd).toBeCloseTo(2.62 * 132, 6)
    expect(inn.source).toBe('SWAP_OTHER'); expect(inn.usd).toBeCloseTo(349, 6)
  })

  it('router hops inside one tx net out', async () => {
    const m = await attribute(W, [tr('0x6', A, R, W, 100000000n), tr('0x6', A, W, R, 40000000n), tr('0x6', USDC, W, R, 210_000000n, 6)], isB20, priceAt, mult)
    expect(m).toHaveLength(1); expect(m[0].raw).toBe(60000000n)
  })

  it('mint from zero is MINT at NAV', async () => {
    const m = await attribute(W, [tr('0x7', A, ZERO, W, 100000000n)], isB20, priceAt, mult)
    expect(m[0]).toMatchObject({ source: 'MINT', usd: 349 })
  })

  it('USDC received for B20 is a SALE', async () => {
    const m = await attribute(W, [tr('0x8', A, W, R, 100000000n), tr('0x8', USDC, R, W, 348_000000n, 6)], isB20, priceAt, mult)
    expect(m[0]).toMatchObject({ direction: 'out', source: 'SALE_USDC', usd: 348 })
  })

  it('LP deposit (stock + USDC out, LP token in) is a move, not a sale', async () => {
    const LP = '0x3f5bf3edac59d650d8fdf9657a71f2f904a3a4ee'
    const m = await attribute(W, [tr('0x9', A, W, R, 100000000n), tr('0x9', USDC, W, R, 349_000000n, 6), tr('0x9', LP, R, W, 10n ** 16n, 18)], isB20, priceAt, mult)
    expect(m).toHaveLength(1)
    expect(m[0]).toMatchObject({ direction: 'out', source: 'TRANSFER_OUT' })
  })

  it('LP withdrawal (LP token out, stock + USDC in) is a transfer in at market, flagged', async () => {
    const LP = '0x3f5bf3edac59d650d8fdf9657a71f2f904a3a4ee'
    const m = await attribute(W, [tr('0xa', LP, W, R, 10n ** 16n, 18), tr('0xa', A, R, W, 100000000n), tr('0xa', USDC, R, W, 349_000000n, 6)], isB20, priceAt, mult)
    expect(m[0]).toMatchObject({ direction: 'in', source: 'TRANSFER_IN', confidence: 'assumed', usd: 349 })
  })

  it('swap whose counter-asset price is implausible falls back to market, flagged', async () => {
    const DUST = '0x00000000000000000000000000000000000000dd'
    prices[DUST] = 0.000001
    const m = await attribute(W, [tr('0xb', A, W, R, 100000000n), tr('0xb', DUST, R, W, 10n ** 18n, 18)], isB20, priceAt, mult)
    expect(m[0]).toMatchObject({ direction: 'out', source: 'SWAP_OTHER', confidence: 'assumed', usd: 349 })
  })
})
