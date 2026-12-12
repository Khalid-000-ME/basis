import { isAddress, getAddress } from 'viem'
import { statement } from '@/lib/data/ledger'
import { renderStatementPdf } from '@/lib/pdf/statement'
import type { Method } from '@/lib/engine/types'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

async function handle(req: Request, address: string, overrides: Record<string, { costUsd: number }>) {
  if (!isAddress(address, { strict: false })) return Response.json({ error: 'not an address' }, { status: 400 })
  const m = new URL(req.url).searchParams.get('method')
  const method = (m === 'LIFO' || m === 'HIFO' ? m : 'FIFO') as Method
  const clean = Object.fromEntries(Object.entries(overrides ?? {}).filter(([, v]) => Number.isFinite(v?.costUsd) && v.costUsd >= 0))
  try {
    const s = await statement(address, method, clean)
    const pdf = await renderStatementPdf(s)
    const name = `basis-statement-${getAddress(address.toLowerCase()).slice(0, 8)}-${method}-${new Date().toISOString().slice(0, 10)}.pdf`
    return new Response(new Uint8Array(pdf), { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' } })
  } catch (e: any) { console.error(e); return Response.json({ error: e?.shortMessage ?? e?.message }, { status: 502 }) }
}
/** GET: statement PDF without overrides (shareable link). */
export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) { return handle(req, (await params).address, {}) }
/** POST { overrides }: PDF that includes the costs the user entered in this browser. */
export async function POST(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const body = await req.json().catch(() => ({}))
  return handle(req, (await params).address, body.overrides ?? {})
}
