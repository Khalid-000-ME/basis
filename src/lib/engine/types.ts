// All quantities are RAW (ERC-20 integer, 8 decimals). Share counts are a VIEW computed at display time
// from the multiplier — never stored. That single decision is the product (PRD §3.1).

export type CostSource = 'SWAP_USDC' | 'SWAP_OTHER' | 'MINT' | 'TRANSFER_IN' | 'OVERRIDE'
export type Confidence = 'high' | 'medium' | 'assumed' | 'user'
export type Method = 'FIFO' | 'LIFO' | 'HIFO'

export type Lot = {
  id: string               // `${txHash}:${logIndex}`
  token: string            // lowercased address
  acquiredAt: number       // unix seconds
  acquiredBlock: number
  txHash: string
  rawAmount: bigint
  rawRemaining: bigint
  costUsd: number | null   // null = genuinely unknown and not even market-priceable
  costSource: CostSource
  confidence: Confidence
  multAtAcq: number        // for "shares then" display only
  note?: string
}

export type DisposalKind = 'SALE_USDC' | 'SWAP_OTHER' | 'BURN' | 'TRANSFER_OUT'
export type Disposal = {
  id: string
  token: string
  lotId: string | null      // null = UNMATCHED
  disposedAt: number
  txHash: string
  rawAmount: bigint
  proceedsUsd: number | null
  costUsd: number | null
  gainUsd: number | null
  kind: DisposalKind
  proceedsConfidence: Confidence
  basisConfidence: Confidence | 'unmatched'
  taxable: boolean          // TRANSFER_OUT is not a sale: it removes lots but realises nothing
  note?: string
}

/** One movement of a B20 token into or out of the wallet, already priced by the attribution layer. */
export type Movement = {
  id: string; token: string; txHash: string; block: number; timestamp: number
  direction: 'in' | 'out'; raw: bigint
  usd: number | null; source: CostSource | DisposalKind; confidence: Confidence
  multiplier: number        // multiplier at that block (or current if unknown)
  note?: string
}

export type ActionKind = 'SPLIT' | 'REVERSE_SPLIT' | 'DIVIDEND' | 'UNKNOWN'
