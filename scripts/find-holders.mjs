// Find SNDKc holders who bought BEFORE the 1→8 split (block 59,674,150) and still hold.
import { createPublicClient, http, parseAbi } from 'viem'
import { base } from 'viem/chains'
const c = createPublicClient({ chain: base, transport: http('https://base-rpc.publicnode.com', { retryCount: 4 }) })
const S = '0xb200000000000000000000397293Cb8cda9a10c5', T = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const logs = []
for (let f = 55_000_000n; f < 59_674_150n; f += 50_000n) logs.push(...await c.request({ method: 'eth_getLogs', params: [{ address: S, topics: [T], fromBlock: '0x' + f.toString(16), toBlock: '0x' + (f + 49_999n).toString(16) }] }))
const rcv = new Map()
for (const l of logs) { const to = '0x' + l.topics[2].slice(26); rcv.set(to, (rcv.get(to) ?? 0) + 1) }
const cands = [...rcv.keys()]
const codes = await Promise.all(cands.map(a => c.getCode({ address: a }).catch(() => '0x')))
const eoas = cands.filter((_, i) => !codes[i] || codes[i] === '0x')
const bal = await c.multicall({ contracts: eoas.map(a => ({ address: S, abi: parseAbi(['function balanceOf(address) view returns (uint256)']), functionName: 'balanceOf', args: [a] })) })
const rows = eoas.map((a, i) => [a, Number(bal[i].result ?? 0n) / 1e8, rcv.get(a)]).filter(r => r[1] > 0).sort((a, b) => b[1] - a[1])
console.log('pre-split SNDKc receivers', cands.length, 'EOAs still holding', rows.length)
rows.slice(0, 15).forEach(r => console.log(r.join('  ')))
