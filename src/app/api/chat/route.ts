import { runAgent, type Event } from '@/lib/agent/run'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

/** POST { messages: [{role, content}], overrides: { [address]: { [lotId]: { costUsd } } } } → NDJSON stream of agent events. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}))
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 4000) }))
  if (!history.length || history.at(-1).role !== 'user') return Response.json({ error: 'last message must be from the user' }, { status: 400 })
  const overrides = Object.fromEntries(Object.entries(body.overrides ?? {}).map(([k, v]) => [k.toLowerCase(), v])) as any

  const enc = new TextEncoder()
  const stream = new ReadableStream({
    async start(ctrl) {
      const emit = (e: Event) => ctrl.enqueue(enc.encode(JSON.stringify(e) + '\n'))
      try { await runAgent(history, { overrides }, emit) }
      catch (e: any) { emit({ type: 'error', error: e?.message ?? String(e) }) }
      ctrl.close()
    },
  })
  return new Response(stream, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store' } })
}
