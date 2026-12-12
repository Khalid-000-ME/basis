import { NextResponse } from 'next/server'
import { isAddress, getAddress } from 'viem'
import { normalize } from 'viem/ens'
import { l1 } from '@/lib/data/rpc'
export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').trim()
  if (isAddress(q, { strict: false })) return NextResponse.json({ address: getAddress(q.toLowerCase()) })
  if (!/\.eth$/i.test(q)) return NextResponse.json({ error: 'Enter a 0x address or an ENS / Basename (.eth)' }, { status: 400 })
  try {
    const a = await l1.getEnsAddress({ name: normalize(q), coinType: 2147492101n }) // Base (ENSIP-11), falls back below
      ?? await l1.getEnsAddress({ name: normalize(q) })
    return a ? NextResponse.json({ address: a }) : NextResponse.json({ error: `${q} does not resolve` }, { status: 404 })
  } catch (e: any) { return NextResponse.json({ error: e.shortMessage ?? e.message }, { status: 502 }) }
}
