// Which free Base RPCs can serve OLD logs (archive), over a wide range, for many addresses?
import fs from 'node:fs'
const RPCS = ['https://base.meowrpc.com','https://base.blockpi.network/v1/rpc/public','https://endpoints.omniatech.io/v1/base/mainnet/public',
 'https://base-pokt.nodies.app','https://gateway.tenderly.co/public/base','https://base.gateway.tenderly.co','https://developer-access-mainnet.base.org',
 'https://base.api.onfinality.io/public','https://api.zan.top/base-mainnet','https://base.lava.build','https://base.drpc.org','https://rpc.notadegen.com/base',
 'https://base-mainnet.public.blastapi.io','https://base.rpc.subquery.network/public','https://base.llamarpc.com','https://1rpc.io/base','https://base-rpc.publicnode.com','https://mainnet.base.org']
const T = '0x2205df4534432b2f60654a3fdb48737ffdaf3e9edb1a498bd985bc026b15b055'
const A = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/683809720944/scratchpad/tokens.json','utf8')).filter(t => t.multiplier !== 1).map(t => t.contract_address)
const call = async (url, method, params) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(20000) })
  const j = await r.json().catch(() => ({ error: { message: `HTTP ${r.status}` } }))
  if (j.error) throw new Error(j.error.message); return j.result
}
const hex = n => '0x' + n.toString(16)
await Promise.all(RPCS.map(async url => {
  const res = []
  for (const [label, from, span, addrs] of [['old-10k', 50_000_000, 10_000, A], ['old-100k', 50_000_000, 100_000, A], ['old-1M', 49_400_000, 1_000_000, A]]) {
    try { const l = await call(url, 'eth_getLogs', [{ address: addrs, topics: [T], fromBlock: hex(from), toBlock: hex(from + span - 1) }]); res.push(`${label}:ok(${l.length})`) }
    catch (e) { res.push(`${label}:${String(e.message).slice(0, 45)}`) }
  }
  console.log(url.padEnd(56), res.join(' | '))
}))
