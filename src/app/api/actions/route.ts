import { NextResponse } from 'next/server'
import { listActions, refreshActions } from '@/lib/data/actions'

export const maxDuration = 60
export const dynamic = 'force-dynamic'
export async function GET() {
  refreshActions().catch(e => console.error('[actions] refresh', e?.shortMessage ?? e)) // fire-and-forget
  try { return NextResponse.json(await listActions()) } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }) }
}
