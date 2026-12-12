// One-time backfill of multiplier-change events before publicnode's window, via Tenderly's free archive
// gateway (1,000-block cap). Merges into data/actions.seed.json.
import fs from 'node:fs'
const URL_ = 'https://gateway.tenderly.co/public/base'
const T = '0x2205df4534432b2f60654a3fdb48737ffdaf3e9edb1a498bd985bc026b15b055'
const A = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/683809720944/scratchpad/tokens.json', 'utf8')).filter(t => t.multiplier !== 1).map(t => t.contract_address)
const FROM = 49_375_000, TO = 55_000_000, STEP = 1000, CONC = 8
const hex = n => '0x' + n.toString(16)
async function get(f, t, tries = 0) {
  try {
    const r = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getLogs', params: [{ address: A, topics: [T], fromBlock: hex(f), toBlock: hex(t) }] }), signal: AbortSignal.timeout(30000) })
    const j = await r.json(); if (j.error) throw new Error(j.error.data || j.error.message); return j.result
  } catch (e) { if (tries > 6) throw e; await new Promise(s => setTimeout(s, 1000 * 2 ** Math.min(tries, 4))); return get(f, t, tries + 1) }
}
const jobs = []; for (let f = FROM; f < TO; f += STEP) jobs.push([f, Math.min(f + STEP - 1, TO - 1)])
const found = []; let done = 0, next = 0
await Promise.all(Array.from({ length: CONC }, async () => { while (next < jobs.length) { const [f, t] = jobs[next++]; found.push(...await get(f, t)); if (++done % 500 === 0) console.log(`${done}/${jobs.length} ranges, ${found.length} events`) } }))
const seedF = 'data/actions.seed.json', seed = JSON.parse(fs.readFileSync(seedF, 'utf8'))
const have = new Set(seed.events.map(e => e.token + e.block))
for (const l of found) {
  const w = l.data.slice(2).match(/.{64}/g).map(x => BigInt('0x' + x)), e = { token: l.address.toLowerCase(), block: Number(BigInt(l.blockNumber)), tx: l.transactionHash, multBeforeWad: w[0].toString(), multAfterWad: w[1].toString(), effectiveAt: Number(w[2] ?? 0n) }
  if (!have.has(e.token + e.block)) seed.events.push(e)
}
seed.events.sort((a, b) => a.block - b.block); seed.scannedFrom = FROM
fs.writeFileSync(seedF, JSON.stringify(seed, null, 1))
console.log('backfill done:', found.length, 'events; seed now', seed.events.length)
