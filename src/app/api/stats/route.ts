import { NextResponse } from 'next/server'
import { tokens, multipliers } from '@/lib/data/registry'
export const dynamic = 'force-dynamic'
/** The three numbers that are the pitch: total, with a corporate action, with a feed. */
export async function GET() {
  try {
    const [ts, m] = await Promise.all([tokens(), multipliers()])
    return NextResponse.json({ tokens: ts.length, withAction: Object.values(m).filter(x => Math.abs(x - 1) > 1e-12).length, withFeed: ts.filter(t => t.navFeed).length })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: 500 }) }
}
