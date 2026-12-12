import PDFDocument from 'pdfkit'

// Renders a statement (the object returned by data/ledger.statement) as an A4 PDF.
// Pure function of its input: the same ledger as the pages, so the numbers match exactly.

type S = any
const INK = '#1b1b18', MUTED = '#6b675d', RULE = '#d9d4c7', GREEN = '#0b5d3b', RED = '#a3261b', AMBER = '#a15c00'
const M = 40, W = 595.28 - 2 * M

/** Built-in PDF fonts are WinAnsi: replace characters they can't draw. */
const t = (s: unknown) => String(s ?? '').replace(/[−–—]/g, '-').replace(/→/g, '->').replace(/…/g, '...').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x00-\xff]/g, '?')
const usd = (n: number | null | undefined) => n == null || !Number.isFinite(n) ? '-' : (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const sgn = (n: number | null | undefined) => n == null ? '-' : (n > 0 ? '+' : '') + usd(n)
const num = (n: number | null | undefined, d = 4) => n == null || !Number.isFinite(n) ? '-' : n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: Math.min(2, d) })
const day = (ts: number) => new Date(ts * 1000).toISOString().slice(0, 10)
const tone = (n: number | null | undefined) => n == null || n === 0 ? INK : n > 0 ? GREEN : RED
const conf = (c: string) => c === 'assumed' ? 'UNKNOWN' : c === 'unmatched' ? 'UNMATCHED' : c === 'user' ? 'YOUR ENTRY' : c.toUpperCase()

type Col = { h: string; w: number; align?: 'left' | 'right'; color?: (row: any) => string }

export function renderStatementPdf(s: S): Promise<Buffer> {
  const doc = new PDFDocument({ size: 'A4', margins: { top: M, bottom: M + 14, left: M, right: M }, bufferPages: true, info: { Title: `Basis statement ${s.wallet}`, Author: 'Basis', Subject: 'Tokenized stock statement (Base)' } })
  const chunks: Buffer[] = []
  doc.on('data', c => chunks.push(c))
  const done = new Promise<Buffer>(res => doc.on('end', () => res(Buffer.concat(chunks))))

  const bottom = () => doc.page.height - doc.page.margins.bottom
  const ensure = (h: number) => { if (doc.y + h > bottom()) doc.addPage() }
  const rule = (y = doc.y, color = RULE) => doc.moveTo(M, y).lineTo(M + W, y).lineWidth(0.6).strokeColor(color).stroke()
  const heading = (txt: string) => { ensure(60); doc.moveDown(0.9); doc.font('Helvetica-Bold').fontSize(12).fillColor(INK).text(t(txt), M, doc.y); doc.moveDown(0.25); rule(); doc.moveDown(0.4) }
  const note = (txt: string, color = MUTED) => { doc.font('Helvetica').fontSize(8).fillColor(color).text(t(txt), M, doc.y, { width: W }); doc.moveDown(0.3) }

  function table(cols: Col[], rows: any[][], rowMeta: any[] = []) {
    const total = cols.reduce((a, c) => a + c.w, 0), k = W / total
    const ws = cols.map(c => c.w * k)
    const drawHead = () => {
      ensure(30); let x = M; const y = doc.y
      doc.font('Helvetica-Bold').fontSize(7).fillColor(MUTED)
      cols.forEach((c, i) => { doc.text(t(c.h.toUpperCase()), x + 2, y, { width: ws[i] - 4, align: c.align ?? 'left', lineBreak: false }); x += ws[i] })
      doc.y = y + 11; rule(doc.y); doc.y += 3
    }
    drawHead()
    rows.forEach((r, ri) => {
      doc.font('Helvetica').fontSize(8)
      const h = Math.max(...r.map((cell, i) => doc.heightOfString(t(cell), { width: ws[i] - 4 }))) + 4
      if (doc.y + h > bottom()) { doc.addPage(); drawHead() }
      let x = M; const y = doc.y
      r.forEach((cell, i) => { doc.fillColor(cols[i].color?.(rowMeta[ri]) ?? INK).text(t(cell), x + 2, y, { width: ws[i] - 4, align: cols[i].align ?? 'left' }); x += ws[i] })
      doc.y = y + h; rule(doc.y, '#ece8de'); doc.y += 2
    })
  }

  // ---- header
  doc.font('Helvetica-Bold').fontSize(20).fillColor(INK).text('Basis', M, M, { continued: true }).fillColor(GREEN).text('.')
  doc.font('Helvetica').fontSize(9).fillColor(MUTED).text('Statement for tokenized stocks held on Base', M, doc.y)
  doc.moveDown(0.8)
  doc.font('Helvetica-Bold').fontSize(10).fillColor(INK).text(s.wallet)
  doc.font('Helvetica').fontSize(8.5).fillColor(MUTED)
    .text(`Generated ${new Date(s.generatedAt * 1000).toISOString().replace('T', ' ').slice(0, 16)} UTC  |  Lot method ${s.method}  |  ` +
      (s.coverage.mode === 'alchemy' ? `Complete history through block ${s.coverage.to.toLocaleString()}` : `PARTIAL history: blocks ${s.coverage.from.toLocaleString()}-${s.coverage.to.toLocaleString()}, current holdings only`))
  doc.moveDown(0.6); rule(doc.y, INK)

  // ---- summary
  const pos: any[] = s.positions
  const taxable = s.disposals.filter((d: any) => d.taxable)
  const value = pos.reduce((a, p) => a + (p.value ?? 0), 0)
  const unreal = pos.reduce((a, p) => a + (p.unrealisedUsd ?? 0), 0)
  const realised = taxable.reduce((a: number, d: any) => a + (d.gainUsd ?? 0), 0)
  const assumed = s.lots.filter((l: any) => l.confidence === 'assumed' && BigInt(l.rawRemaining) > 0n).length
  const gaps = taxable.filter((d: any) => d.gainUsd == null).length
  doc.moveDown(0.7)
  const boxes: [string, string, string][] = [['Value (priced)', usd(value), INK], ['Unrealised', sgn(unreal), tone(unreal)], [`Realised (${s.method})`, sgn(realised), tone(realised)], ['Needs review', String(assumed + gaps), assumed + gaps ? AMBER : INK]]
  const y0 = doc.y, bw = W / 4
  boxes.forEach(([l, v, c], i) => {
    doc.font('Helvetica-Bold').fontSize(7).fillColor(MUTED).text(l.toUpperCase(), M + i * bw, y0, { width: bw - 8 })
    doc.font('Helvetica-Bold').fontSize(15).fillColor(c).text(t(v), M + i * bw, y0 + 11, { width: bw - 8 })
  })
  doc.y = y0 + 36

  // ---- holdings
  heading('Holdings')
  if (!pos.length) note('No tokenized-stock positions held.')
  else table(
    [{ h: 'Position', w: 70 }, { h: 'Tokens', w: 62, align: 'right' }, { h: 'Mult.', w: 40, align: 'right' }, { h: 'Shares', w: 58, align: 'right' }, { h: 'Price/token', w: 62, align: 'right' }, { h: 'Source', w: 46 }, { h: 'Value', w: 66, align: 'right' }, { h: 'Cost', w: 66, align: 'right' }, { h: 'Unrealised', w: 70, align: 'right', color: m => tone(m) }],
    pos.map(p => [p.symbol, num(Number(p.raw) / 1e8), p.hasAction ? num(p.multiplier, 6) : '1', num(p.shares), usd(p.price.usdPerRaw), p.price.state.replace('_', ' '), p.value == null ? 'withheld' : usd(p.value), usd(p.costUsd), sgn(p.unrealisedUsd)]),
    pos.map(p => p.unrealisedUsd),
  )
  note('Value = tokens x price per token. Shares = tokens x multiplier. FEED = Chainlink NAV updated within 1 hour; POOL = deepest DEX pool; NO PRICE = dollar value withheld.')

  // ---- corporate actions
  const acts = pos.flatMap(p => p.actions.map((a: any) => ({ ...a, symbol: p.symbol })))
  const split = pos.filter(p => p.naive && p.costUsd && Math.abs(p.multiplier - 1) > 0.01)
  if (acts.length) {
    heading('Corporate actions affecting these positions')
    for (const a of acts) {
      ensure(40)
      doc.font('Helvetica-Bold').fontSize(9).fillColor(INK).text(t(`${a.symbol}  ${a.kind}${a.effectiveAt ? '  effective ' + day(a.effectiveAt) : ''}`), M, doc.y)
      note(a.text, INK)
    }
    for (const p of split) {
      const naive = p.naive.value * (Number(p.costedRaw) / Number(p.raw || 1)) - p.costUsd
      note(`${p.symbol}: a tracker that counts shares would report ${sgn(naive)} (shares x per-token price). The actual unrealised result is ${sgn(p.unrealisedUsd)}; the corporate action is not profit.`, AMBER)
    }
  }

  // ---- lots
  heading('Tax lots (acquisitions)')
  const lots = [...s.lots].sort((a: any, b: any) => a.acquiredAt - b.acquiredAt)
  if (!lots.length) note('No acquisitions in the indexed history.')
  else table(
    [{ h: 'Acquired', w: 54 }, { h: 'Asset', w: 46 }, { h: 'Tokens', w: 60, align: 'right' }, { h: 'Shares then->now', w: 80, align: 'right' }, { h: 'Cost', w: 62, align: 'right' }, { h: '$/share then->now', w: 92, align: 'right' }, { h: 'Basis', w: 58, color: m => m === 'assumed' ? AMBER : INK }, { h: 'Remaining', w: 58, align: 'right' }],
    lots.map((l: any) => {
      const raw = Number(l.rawAmount) / 1e8, m = s.tokens[l.token]?.multiplier ?? 1, ch = Math.abs(l.multAtAcq - m) > 1e-12
      const st = raw * l.multAtAcq, sn = raw * m
      return [day(l.acquiredAt), s.tokens[l.token]?.symbol ?? '?', num(raw), ch ? `${num(st)} -> ${num(sn)}` : num(st), usd(l.costUsd),
        l.costUsd == null ? '-' : ch ? `${usd(l.costUsd / st)} -> ${usd(l.costUsd / sn)}` : usd(l.costUsd / st), conf(l.confidence), num(Number(l.rawRemaining) / 1e8)]
    }),
    lots.map((l: any) => l.confidence),
  )
  note('Lots are stored in raw token units with the USD actually paid; corporate actions never edit them. UNKNOWN = bare transfer in, valued at market on the day until the holder confirms the real cost.')

  // ---- realised
  heading(`Realised gains (${s.method})`)
  const years: Record<string, { p: number; c: number; g: number; n: number; gaps: number }> = {}
  for (const d of taxable) { const y = String(new Date(d.disposedAt * 1000).getUTCFullYear()); const e = years[y] ??= { p: 0, c: 0, g: 0, n: 0, gaps: 0 }; e.n++; e.p += d.proceedsUsd ?? 0; e.c += d.costUsd ?? 0; e.g += d.gainUsd ?? 0; if (d.gainUsd == null) e.gaps++ }
  if (!taxable.length) note('No sales or swaps in the indexed history.')
  else {
    table([{ h: 'Tax year', w: 60 }, { h: 'Lines', w: 40, align: 'right' }, { h: 'Proceeds', w: 80, align: 'right' }, { h: 'Cost basis', w: 80, align: 'right' }, { h: 'Gain', w: 80, align: 'right', color: m => tone(m) }, { h: 'Lines without basis', w: 80, align: 'right' }],
      Object.entries(years).map(([y, e]) => [y, String(e.n), usd(e.p), usd(e.c), sgn(e.g), String(e.gaps)]), Object.values(years).map(e => e.g))
    doc.moveDown(0.6)
    const lotsById = new Map(s.lots.map((l: any) => [l.id, l]))
    table(
      [{ h: 'Disposed', w: 54 }, { h: 'Asset', w: 44 }, { h: 'Acquired', w: 58 }, { h: 'Shares', w: 52, align: 'right' }, { h: 'Proceeds', w: 64, align: 'right' }, { h: 'Cost', w: 64, align: 'right' }, { h: 'Gain', w: 64, align: 'right', color: m => tone(m) }, { h: 'Basis', w: 60 }, { h: 'Kind', w: 52 }],
      taxable.map((d: any) => { const l: any = d.lotId ? lotsById.get(d.lotId) : null
        return [day(d.disposedAt), s.tokens[d.token]?.symbol ?? '?', l ? day(l.acquiredAt) : 'UNMATCHED', num(Number(d.rawAmount) / 1e8 * (s.tokens[d.token]?.multiplier ?? 1)), usd(d.proceedsUsd), usd(d.costUsd), sgn(d.gainUsd), conf(d.basisConfidence), d.kind.replace('_', ' ')] }),
      taxable.map((d: any) => d.gainUsd),
    )
  }
  const moves = s.disposals.length - taxable.length
  if (moves) note(`${moves} transfer(s) out to other addresses are treated as moves, not sales: lots leave this wallet and no gain is realised.`)

  // ---- notes
  heading('Notes')
  note('UNMATCHED lines are disposals larger than the acquisitions visible on-chain; their gain is left blank, never set to zero. Gas and fees are not deducted. Share counts use today\'s multiplier.')
  note('Not tax advice. Basis produces a record from public on-chain data; it does not file anything. Prices: Chainlink NAV feeds and DEX pools on Base. Token list: Coinbase.')

  // ---- footer on every page
  const range = doc.bufferedPageRange()
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(i)
    doc.page.margins.bottom = 0 // writing inside the bottom margin must not trigger a new page
    const y = doc.page.height - M + 2
    doc.font('Helvetica').fontSize(7).fillColor(MUTED)
    doc.text(t(`Basis statement  |  ${s.wallet}  |  ${s.method}`), M, y, { width: W / 2, lineBreak: false })
    doc.text(`Page ${i + 1} of ${range.count}`, M + W / 2, y, { width: W / 2, align: 'right', lineBreak: false })
  }
  doc.end()
  return done
}
