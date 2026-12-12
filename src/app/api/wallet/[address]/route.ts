import { NextResponse } from 'next/server'
import { isAddress } from 'viem'
import { statement } from '@/lib/data/ledger'
import type { Method } from '@/lib/engine/types'
export const dynamic = 'force-dynamic'
export const maxDuration = 300

async function handle(req: Request, address: string, overrides: Record<string, { costUsd: number }>) {
  if (!isAddress(address, { strict: false })) return NextResponse.json({ error: 'not an address' }, { status: 400 })
  const u = new URL(req.url)
  const method = (['FIFO', 'LIFO', 'HIFO'].includes(u.searchParams.get('method') ?? '') ? u.searchParams.get('method') : 'FIFO') as Method
  const extra = (u.searchParams.get('tokens') ?? '').split(',').filter(a => isAddress(a))
  const clean = Object.fromEntries(Object.entries(overrides ?? {}).filter(([, v]) => Number.isFinite(v?.costUsd) && v.costUsd >= 0))
  try { return NextResponse.json(await statement(address, method, clean, extra)) }
  catch (e: any) { console.error(e); return NextResponse.json({ error: e.shortMessage ?? e.message }, { status: 502 }) }
}
export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) { return handle(req, (await params).address, {}) }
/** POST { overrides: { [lotId]: { costUsd } } } — overrides live in the browser; the server stores nothing user-specific. */
export async function POST(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const body = await req.json().catch(() => ({}))
  return handle(req, (await params).address, body.overrides ?? {})
}
