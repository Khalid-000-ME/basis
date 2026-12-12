import { describe, it, expect } from 'vitest'
import { classify, explain } from '@/lib/engine/actions'

describe('corporate actions', () => {
  it('detects multiplier change and classifies SPLIT/DIVIDEND/UNKNOWN', () => {
    expect(classify(1, 8).kind).toBe('SPLIT')                     // SNDKc, real
    expect(classify(1, 1.0005003893019802).kind).toBe('DIVIDEND') // AAPLc, real
    expect(classify(1, 1.009616788989133).kind).toBe('DIVIDEND')  // PFEc, real
    expect(classify(1, 0.1).kind).toBe('REVERSE_SPLIT')
    expect(classify(1, 0.9999).kind).toBe('UNKNOWN')
  })
  it('ratio of 1.5 is classified UNKNOWN, not SPLIT', () => {
    expect(classify(1, 1.5).kind).toBe('UNKNOWN')
    expect(classify(1, 1.558821201905387).kind).toBe('UNKNOWN')   // PMc — cause unverified
  })
  it('explanation states the dollar position did not change', () => {
    const e = explain('SNDKc', 1, 8)
    expect(e.text).toMatch(/share count went from 1 to 8/)
    expect(e.text).toMatch(/divided by 8/)
    expect(e.text).toMatch(/dollar position/)
  })
  it('never names a cause for UNKNOWN', () => expect(explain('PMc', 1, 1.5588).text).toMatch(/not guessing/))
})
