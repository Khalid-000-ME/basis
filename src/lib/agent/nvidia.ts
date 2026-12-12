import 'server-only'

// NVIDIA NIM (OpenAI-compatible). Nemotron does the reasoning; Basis does the arithmetic.
const URL_ = process.env.NVIDIA_BASE_URL || 'https://integrate.api.nvidia.com/v1'
export const MODEL = process.env.NVIDIA_MODEL || 'nvidia/nemotron-3.5-super-vl-120b-a12b'
const FALLBACK = process.env.NVIDIA_FALLBACK_MODEL || 'nvidia/nemotron-3.5-lightning-30b-a3b'

export type Msg =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string }
export type ToolCall = { id: string; type: 'function'; function: { name: string; arguments: string } }
export type ToolDef = { type: 'function'; function: { name: string; description: string; parameters: object } }

export async function chat(messages: Msg[], tools: ToolDef[], model = MODEL): Promise<{ content: string | null; tool_calls?: ToolCall[]; model: string }> {
  const key = process.env.NVIDIA_API_KEY
  if (!key) throw new Error('NVIDIA_API_KEY is not set')
  const r = await fetch(`${URL_}/chat/completions`, {
    method: 'POST', signal: AbortSignal.timeout(90_000),
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, tools, tool_choice: 'auto', temperature: 0.2, max_tokens: 1800 }),
  })
  if (!r.ok) {
    const body = (await r.text()).slice(0, 300)
    if (model !== FALLBACK && (r.status >= 500 || r.status === 429 || r.status === 404)) return chat(messages, tools, FALLBACK)
    throw new Error(`NVIDIA ${r.status}: ${body}`)
  }
  const j = await r.json()
  const m = j.choices?.[0]?.message ?? {}
  return { content: m.content ?? null, tool_calls: m.tool_calls?.length ? m.tool_calls : undefined, model }
}
