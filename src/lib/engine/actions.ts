import type { ActionKind } from './types'

// Clean split ratios. A multiplier ratio within 0.1% of one of these, and ≥ 2, is a SPLIT.
const CLEAN = [2, 3, 4, 5, 6, 8, 10, 15, 20, 25, 30, 50, 100]
const near = (x: number, y: number) => Math.abs(x / y - 1) < 0.001

/**
 * PRD §3.5, tightened. Thresholds are heuristics, so we only name what is unambiguous:
 * - clean integer ratio ≥ 2           → SPLIT          (SNDKc 1→8)
 * - clean 1/n                          → REVERSE_SPLIT
 * - 1 < ratio < 1.10                   → DIVIDEND       (reinvested distribution; AAPLc, MSFTc…)
 * - anything else, INCLUDING 1.5 (3:2 split or special dividend?) and PMc's 1.5588 → UNKNOWN
 */
export function classify(multBefore: number, multAfter: number): { kind: ActionKind; ratio: number } {
  const ratio = multAfter / multBefore
  if (ratio >= 2 && CLEAN.some(n => near(ratio, n))) return { kind: 'SPLIT', ratio }
  if (ratio <= 0.5 && CLEAN.some(n => near(ratio, 1 / n))) return { kind: 'REVERSE_SPLIT', ratio }
  if (ratio > 1 && ratio < 1.10) return { kind: 'DIVIDEND', ratio }
  return { kind: 'UNKNOWN', ratio }
}

const f = (n: number) => n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(2) : n.toPrecision(n < 1.1 ? 8 : 4).replace(/\.?0+$/, '')

/** Plain-language note for a holder (PRD §5 /actions). Never claims a cause we can't see. */
export function explain(symbol: string, before: number, after: number) {
  const { kind, ratio } = classify(before, after)
  const pct = (ratio - 1) * 100
  const head = `Multiplier ${f(before)} → ${f(after)}.`
  const body = kind === 'SPLIT'
    ? `If you held 1 token you still hold 1 token; your share count went from ${f(before)} to ${f(after)} and your cost per share divided by ${f(ratio)}.`
    : kind === 'REVERSE_SPLIT'
    ? `If you held 1 token you still hold 1 token; your share count fell by a factor of ${f(1 / ratio)} and your cost per share rose by the same factor.`
    : kind === 'DIVIDEND'
    ? `Looks like a reinvested distribution: each token now represents ${pct.toFixed(4)}% more shares.`
    : `Each token now represents ${pct >= 0 ? '+' : ''}${pct.toFixed(2)}% shares. The multiplier alone cannot tell us whether this was a split, a special dividend or another adjustment, so we are not guessing.`
  return { kind, ratio, text: `${head} ${body} Your token count did not change, and neither did your dollar position.` }
}
