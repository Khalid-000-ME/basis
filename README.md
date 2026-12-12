# Basis

**The statement your on-chain stocks never came with.**

Basis turns any Base wallet that holds tokenized stocks into a brokerage-style statement: holdings, cost basis,
profit and loss, tax lots and realised gains, with a PDF and a CSV for your accountant. A built-in agent answers
questions about it in plain English, using the same numbers.

**Live:** [basis.luffyy.tech](https://basis.luffyy.tech) · Built for **Stocks Maxxing** on [Base](https://base.org) ·
No token, no contracts, read-only.

---

## Contents
1. [The problem](#the-problem)
2. [What Basis does](#what-basis-does)
3. [A real example](#a-real-example)
4. [Using the app](#using-the-app)
5. [How it works](#how-it-works)
6. [Architecture](#architecture)
7. [API](#api)
8. [Running locally](#running-locally)
9. [Deploying](#deploying)
10. [Tests](#tests)
11. [Limitations](#limitations)
12. [FAQ](#faq)

---

## The problem

Tokenized stocks on Base are real equity exposure held in your own wallet. **498** of them are listed as of Dec 2026, including
Apple, Nvidia, Google, Microsoft, Meta and Tesla. But a wallet is not a brokerage account:

- **No statement.** A broker tells you what you paid, what it's worth, and what you owe tax on. A wallet shows only a balance.
- **Corporate actions break trackers.** B20 tokens handle splits and dividends by changing a **multiplier** (how many shares
  one token represents). Your token balance never changes. A tracker that counts *shares* and multiplies by the *token* price
  reports a split as profit. When SanDisk (SNDKc) split **1→8**, those trackers showed holders an 8× gain that never happened.
- **Prices are thin.** Only **13** tokens have a Chainlink NAV feed. About 97% of positions need a pool price or have none,
  and most tools hide that instead of telling you.
- **Tax needs lots, not balances.** Realised gains depend on which purchase each sale is matched to (FIFO, LIFO or HIFO).
  No wallet tool does that for tokenized stocks.

By 11 Dec 2026, **18** tokens had a corporate action (17 at the start of the campaign, then YUMc's arrived).

## What Basis does

| | |
|---|---|
| **Statement** | Holdings, value today, what you paid, unrealised P&L, realised P&L, and the price source for every position. |
| **Split-proof lots** | Every lot is stored in raw token units, so a split or dividend can't change your cost or create fake profit. |
| **Tax lots** | FIFO, LIFO or HIFO matching, a tax-year filter, and a CSV export your accountant can open. |
| **PDF statement** | A4 statement with a summary, holdings, corporate actions, every lot, and realised gains by tax year. |
| **Corporate actions** | A public page listing every split and dividend on Base, in plain language, with links to Basescan. |
| **Agent** | Ask *"why am I down?"* or *"what are my realised gains for 2026 under HIFO?"*. Answers come from tool calls on the ledger. |
| **Honesty** | When Basis can't see what you paid, it says so and asks you. It never invents a cost. |

## A real example

Wallet `0xf530…fa275` bought SNDKc before its 1→8 split:

```
share-counting tracker:  shares × per-token price          =  +$46,443   ✗ (the split counted as profit)
Basis:                   raw tokens × price − what you paid =   −$2,492   ✓ (paid $9,483, worth $6,991)
```

The same holder, seen two ways. Live prices move, so exact figures drift day to day.

## Using the app

1. **Home (`/`)** — paste a wallet address or ENS name. Recent wallets are remembered on your device (never sent anywhere).
2. **Statement (`/w/<address>`)**
   - *Worth today*, *Profit / loss (held)*, *Realised*, and *Needs your input* at the top.
   - A row per stock with what you paid, profit or loss, and notes (split, dividend, price source).
   - *What other trackers would show* vs *Your real result*, side by side.
   - Switch FIFO / LIFO / HIFO in the header; *Download PDF*; *Ask about this wallet* opens the agent.
3. **Lots (`/w/<address>/lots`)** — every purchase or transfer in. Lots whose cost Basis can't see are listed first with an
   *I paid $…* box. What you enter is saved in your browser and used everywhere (statement, tax, PDF, agent).
4. **Tax (`/w/<address>/tax`)** — every sale matched to lots, by year. *Download CSV for my accountant*. Sales with a missing cost
   stay visible and flagged, not dropped.
5. **Splits & dividends (`/actions`)** — every multiplier change across all tokens, no wallet needed.
6. **Ask (`/ask`)** — multi-chat agent with a collapsible sidebar. Chats are stored locally. Statement cards render inline.

## How it works

### 1. Wallet history
- **Transfers:** with an Alchemy key, `alchemy_getAssetTransfers` returns the full B20 history since launch in one call per wallet.
  Without one, Basis scans `Transfer` logs on a public RPC (from block 55,000,000, ≈ early Nov 2026).
- **Netting:** transfers are grouped per transaction, so a swap becomes one lot rather than several movements.

### 2. Cost basis
Each incoming lot gets a cost and a confidence:

| Source | Confidence |
|---|---|
| USDC leaving the wallet in the same transaction | high |
| Another asset leaving in the same tx, priced at that time | medium |
| A mint at NAV | medium |
| A bare transfer in (*Sent to you*) | **unknown** — valued at market and flagged until you enter a cost |

### 3. Corporate actions
- Each B20 token emits a multiplier-update event (`0x2205df45…`, data = old WAD, new WAD, effective time).
- Only tokens whose current multiplier ≠ 1 can have had one, so only those are scanned (seeded in `data/actions.seed.json`,
  refreshed by `scripts/backfill-actions.mjs`).
- **Classification:** a clean ratio ≥ 2 is a **split**; +0–10% is a **reinvested dividend**; anything else is **unknown**
  (for example PMc's ×1.5588, whose cause isn't verified). Changes without a dated event are shown as *adjusted at an unknown date*.

### 4. Valuation
- `value = raw tokens × price per raw token`; `shares = raw tokens × multiplier`.
- **Price source:** a Chainlink NAV feed if it updated within the last hour (`FEED`), otherwise the deepest DEX pool (`POOL`),
  otherwise no dollar figure (`NO PRICE`). The source is shown on every row.

### 5. Lot matching
- Sales are matched to lots by FIFO, LIFO or HIFO (highest cost first).
- A sale with no matching lot is kept as `UNMATCHED`, and a sale of an unknown-cost lot as `UNKNOWN`. Neither is dropped,
  so totals are never quietly flattered.

### 6. Agent
- Uses an OpenAI-compatible chat API (NVIDIA NIM, Nemotron models) with tool calling, streamed to the browser as NDJSON.
- Tools: `get_statement`, `get_lots`, `get_realised`, `list_corporate_actions`.
- **The model does the talking; the ledger does the maths.** Every number in an answer comes from a tool result, so the model can't
  repeat the share-counting mistake. Your manual costs are sent with each request, so the agent's numbers match your pages.

## Architecture

```
Browser (Next.js app router, React Query, Tailwind v4)
  │
  ├── /api/resolve        ENS → address
  ├── /api/wallet/:addr   statement (GET), with your manual costs (POST)
  │     └── /pdf          PDF statement (pdfkit)
  ├── /api/actions        all corporate actions
  ├── /api/stats          coverage numbers for the home page
  └── /api/chat           agent, streamed NDJSON
          │
          ▼
src/lib
  ├── data/     registry (Coinbase tokenized-stock list), rpc, wallet history, prices, actions, ledger, SQLite cache
  ├── engine/   lots, attribution (cost), actions (classification), valuation — pure functions, unit-tested
  ├── agent/    tool definitions and the tool-calling loop
  └── pdf/      statement renderer
```

- **Cache:** Node's built-in `node:sqlite`, no database server. Local: `.data/basis.sqlite`. On Vercel: `/tmp/basis`.
  Override with `BASIS_DATA_DIR`.
- **Stack:** Next.js 15, React 19, TypeScript, viem, pdfkit, Tailwind CSS v4, Vitest.

## API

| Method | Route | Returns |
|---|---|---|
| GET | `/api/resolve?q=<address or ENS>` | `{ address }` |
| GET | `/api/wallet/<address>?method=FIFO\|LIFO\|HIFO` | full statement JSON |
| POST | `/api/wallet/<address>` | same, with `{ overrides }` (your manual costs) in the body |
| GET/POST | `/api/wallet/<address>/pdf` | `application/pdf` |
| GET | `/api/actions` | every corporate action, classified |
| GET | `/api/stats` | token, feed and action counts |
| POST | `/api/chat` | NDJSON stream of tool calls, text and statement cards |

## Running locally

Requires **Node 22** (for `node:sqlite`).

```bash
git clone https://github.com/Khalid-000-ME/basis.git
cd basis
npm install
cp .env.example .env.local   # then fill in keys (see below)
npm run dev                  # http://localhost:3000
```

| Variable | Needed for | Notes |
|---|---|---|
| `ALCHEMY_API_KEY` or `ALCHEMY_BASE_MAINNET_URL` | full wallet history | Optional. Without it, a public RPC is used with shorter history. |
| `BASE_RPC_URL` | any archive Base RPC | Optional alternative to Alchemy. |
| `NVIDIA_API_KEY` | the agent | Free credits at build.nvidia.com. |
| `NVIDIA_MODEL` | model override | Optional. |
| `BASIS_DATA_DIR` | cache location | Optional. |

Never commit `.env.local`; it's gitignored.

Useful scripts:
- `node scripts/backfill-actions.mjs` — rebuild the corporate-action seed.
- `node scripts/find-holders.mjs` — find wallets holding split tokens (for testing).
- `node scripts/probe-rpcs.mjs` — check which public RPCs support the log ranges needed.

## Deploying

Deployed on **Vercel**:
- Root directory: the repo root. Node version: 22.x (set in `package.json` `engines`).
- Add the env variables above in *Project → Settings → Environment Variables*.
- `next.config.ts` bundles `data/**` with the server functions and keeps `pdfkit` external; long routes set `maxDuration`.

## Tests

```bash
npm test
```

27 tests cover:
- the SNDKc invariant (a split never changes cost or creates profit)
- FIFO, LIFO and HIFO matching, and `UNMATCHED` sales
- cost attribution confidence
- corporate-action classification
- valuation and price-source selection

## Limitations
- **Not tax advice.** Basis shows the numbers; your accountant decides how to file.
- Costs for tokens *sent to you* can't be seen on-chain; enter them on the Lots page.
- Tokens without a feed or a liquid pool show no dollar value rather than a guessed one.
- Corporate actions are inferred from multiplier changes; issuer announcements may add context Basis doesn't have.
- Manual costs and chats are stored in your browser only.

## FAQ

**Does Basis need my wallet to connect or sign?** No. It's read-only; you only paste a public address.

**Why does my tracker show a huge profit?** It likely multiplies shares (after a split) by the per-token price. See the example above.

**Is there a token or contract?** No.

**Which stocks are covered?** All Coinbase-listed tokenized stocks on Base (498), with corporate actions handled for all 18 that have had one.

---

MIT licensed.
