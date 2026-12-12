# Basis — the statement your self-custodied stocks don't come with

**498** tokenized stocks on Base. **17** had had a corporate action when we started (18 by 11 Dec, when YUMc's arrived),
including Apple, Nvidia, Google, Microsoft and Meta. SanDisk is at **8×**. Only **13** have a Chainlink NAV feed (the API listed 14 on 10 Dec), so ~97% of positions need a pool price or get no price at all.

B20 handles splits and dividends by changing a multiplier, not your balance. Your token count never moves;
your share count does. A tracker that counts shares reports SanDisk's 1→8 as a 700% profit. Basis stores
every lot in **raw units**, so a corporate action can't touch it.

```
share-counting tracker:  336.8 shares × $689 per-token price   = +$200,372
Basis:                   42.1 raw × $689 − $31,728 paid       =   −$2,715
```
(Real wallet `0x723a…239e`, which bought SNDKc before the split.)

## Ask for your statement

The home page is a chat. Ask in plain English, for example *"show my statement for 0x…"*, *"what did I pay per share before
and after the split?"* or *"realised gains for 2026 under HIFO?"*. **NVIDIA Nemotron**
(`nemotron-3.5-super`, via NVIDIA NIM) answers by calling Basis's tools: statement, lots, realised gains and corporate actions.

The model does the talking; the ledger does the maths. Every number in an answer comes from a tool result, so the
LLM can't make the share-counting mistake itself. Each tool call shows live in the chat, statement cards render inline,
and cost overrides you entered on the Lots page are sent along, so the chat's numbers match yours.

## Pages
- `/actions`: every multiplier change across all tokens, in plain language, with its on-chain tx. Public, no wallet.
- `/w/[address]`: holdings, value, cost, unrealised, price badge (`FEED`/`POOL`/`NO PRICE`), corporate-action flags.
- `/w/[address]/lots`: every lot in raw units, with shares and cost per share then → now. `UNKNOWN BASIS` rows take a manual cost.
- `/w/[address]/tax`: FIFO/LIFO/HIFO, year filter, CSV export. `UNMATCHED` and `UNKNOWN` lines stay in.
- **PDF statement:** a *Download PDF* button on every statement page and on the chat's statement card, or just ask the chat for a PDF.
  The A4 statement has a summary, holdings, corporate actions (with the share-counting tracker figure for contrast), every tax lot,
  and realised gains by tax year, rendered from the same ledger as the pages. Costs you entered on the Lots page are included.

## How it works
- **Corporate actions** come from the token's own multiplier-update event
  (`0x2205df45…`, data = old WAD, new WAD, effective time). Only tokens whose multiplier ≠ 1 can have
  had one, so only those are scanned.
- **Lots** come from ERC-20 `Transfer`s, netted per transaction. Cost is the same-tx USDC outflow (high confidence),
  another asset priced at the time (medium), a mint at NAV (medium), or a bare transfer marked
  `UNKNOWN`, valued at market until you override it. A cost is never invented silently.
- **Classification:** a clean ratio ≥ 2 is a split, +0–10% is a reinvested distribution, and anything else is `UNKNOWN`
  (including ×1.5 and PMc's ×1.5588, whose cause is unverified).
- **Valuation:** raw × per-raw-token price. The feed is used if it updated in the last hour, otherwise the deepest pool, otherwise no dollar figure.

## Run
```bash
cd basis && npm install
npm test          # 24 tests: the SNDKc invariant, FIFO/LIFO/HIFO, UNMATCHED, attribution, classification
npm run dev
```
Put `NVIDIA_API_KEY` (chat) and `ALCHEMY_API_KEY` or `ALCHEMY_BASE_MAINNET_URL` (full wallet history) in `.env.local`; see `.env.example`. Data is cached in `.data/basis.sqlite`
(Node's built-in SQLite; no database server).

Not tax advice. MIT.
