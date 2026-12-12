import 'server-only'
import { chat, MODEL, type Msg } from './nvidia'
import { TOOLS, runTool, type Ctx } from './tools'

export const SYSTEM = `You are Basis, a statement assistant for people who hold tokenized stocks (B20 tokens such as AAPLc, NVDAc, SNDKc) in their own wallet on Base.

How B20 works — this is the whole point, never get it wrong:
- Corporate actions (splits, dividends) change a per-token MULTIPLIER, never the token balance. Shares = tokens × multiplier.
- Prices are per TOKEN. USD value = tokens × price per token. NEVER multiply shares by the per-token price (that turns SanDisk's 1→8 split into a fake +700% profit).
- A split changes share count and cost per share; it does NOT change dollars or profit.

Rules:
1. Every number you state must come from a tool result in this conversation. Do not do your own price or P&L arithmetic beyond simple sums of tool values. If you need data, call a tool.
2. If the user hasn't given a wallet and the question needs one, ask for a 0x address or .eth/Basename. Reuse an address given earlier in the conversation.
3. Be honest about data quality: mention UNKNOWN_BASIS lots (cost assumed at market — the user can enter the real cost on the Lots page), UNMATCHED/no-basis lines, NO_PRICE positions (dollar value withheld), POOL vs FEED prices, and partial history.
4. When a position had a split and the tool gives shareCountingTrackerWouldShowUsd, you may contrast it with the real figure.
5. Not tax advice: you produce a record. Exports: a PDF statement (the statement card shows a Download PDF button, and the statement tool returns a direct pdf link) and a CSV on the tax page. If the user asks for a PDF or a downloadable statement, call get_statement for their wallet and method, then give the pdf link and mention the button.
6. Links: use the paths tools return EXACTLY, as relative markdown links like [Download PDF](/api/wallet/0x…/pdf?method=FIFO). Never add a domain or invent a URL. Describe corporate actions using the multiplierBefore → multiplierAfter values given (a split is e.g. 1 → 8, never reversed).
7. Never show tool or field names (like get_statement or shareCountingTrackerWouldShowUsd) — describe them in plain words.
8. Be concise. Lead with the answer. Use short markdown: a small table for positions, bold key figures, $ with 2 decimals. Link pages with markdown links using the paths tools return.`

/** Models sometimes prepend an invented host to our relative paths; strip it so links stay in-app. */
export const cleanLinks = (s: string) => s.replace(/https?:\/\/[a-z0-9.-]+(?=\/(?:w|api|actions)\b)/gi, '')

export type Event =
  | { type: 'tool_call'; id: string; name: string; args: unknown }
  | { type: 'tool_result'; id: string; name: string; ok: boolean; result?: unknown; error?: string }
  | { type: 'answer'; content: string; model: string }
  | { type: 'error'; error: string }

export async function runAgent(history: { role: 'user' | 'assistant'; content: string }[], ctx: Ctx, emit: (e: Event) => void) {
  const messages: Msg[] = [{ role: 'system', content: SYSTEM }, ...history.slice(-16)]
  for (let step = 0; step < 6; step++) {
    const res = await chat(messages, TOOLS)
    if (!res.tool_calls) { emit({ type: 'answer', content: cleanLinks(res.content?.trim() || '(no answer)'), model: res.model }); return }
    messages.push({ role: 'assistant', content: res.content ?? '', tool_calls: res.tool_calls })
    for (const tc of res.tool_calls) {
      let args: any = {}
      try { args = JSON.parse(tc.function.arguments || '{}') } catch {}
      emit({ type: 'tool_call', id: tc.id, name: tc.function.name, args })
      try {
        const out = await runTool(tc.function.name, args, ctx)
        emit({ type: 'tool_result', id: tc.id, name: tc.function.name, ok: true, result: out })
        messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(out).slice(0, 24_000) })
      } catch (e: any) {
        const error = e?.shortMessage ?? e?.message ?? String(e)
        emit({ type: 'tool_result', id: tc.id, name: tc.function.name, ok: false, error })
        messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify({ error }) })
      }
    }
  }
  emit({ type: 'answer', content: 'I needed too many steps for that one. Try asking more specifically.', model: MODEL })
}
