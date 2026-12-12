'use client'
import { useEffect, useRef } from 'react'

/** A slow, flowing field of ASCII glyphs and ledger digits; brighter near the cursor. */
const RAMP = ' .·:-=+*#'
export default function AsciiField() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const CW = 10, CH = 16
    let w = 0, h = 0, raf = 0
    const m = { x: -1e4, y: -1e4 }
    const fit = () => {
      const d = Math.min(devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight
      c.width = w * d; c.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.font = '13px ui-monospace, Menlo, monospace'; ctx.textBaseline = 'top'
    }
    fit(); const ro = new ResizeObserver(fit); ro.observe(c)
    const mv = (e: PointerEvent) => { const r = c.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top }
    addEventListener('pointermove', mv)
    const draw = (now: number) => {
      const t = now / 1000
      ctx.clearRect(0, 0, w, h)
      const cols = Math.ceil(w / CW), rows = Math.ceil(h / CH)
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const u = x / cols, v = y / rows
        let n = Math.sin(u * 7 + t * 0.4) + Math.sin(v * 9 - t * 0.3 + u * 3) + Math.sin((u + v) * 5 + t * 0.25)
        n = (n + 3) / 6
        const px = x * CW, py = y * CH, d = Math.hypot(px - m.x, py - m.y)
        const glow = Math.max(0, 1 - d / 180)
        n = Math.min(1, n * 0.9 + glow * 0.5)
        const k = Math.floor(n * n * (RAMP.length - 1))
        if (!k) continue
        const digit = glow > 0.15 && (x * 7 + y * 13) % 5 === 0
        const ch = digit ? String((x * 3 + y + Math.floor(t * 2)) % 10) : RAMP[k]
        const a = 0.16 + n * 0.45 + glow * 0.4
        ctx.fillStyle = glow > 0.2 || n > 0.82 ? `rgba(36,86,245,${a})` : `rgba(18,18,20,${a * 0.7})`
        ctx.fillText(ch, px, py)
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', mv) }
  }, [])
  return <canvas ref={ref} aria-hidden className="pointer-events-none block h-full w-full" />
}
