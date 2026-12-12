'use client'
import { useEffect, useRef } from 'react'

/** Columns of ASCII glyphs forming a slow price-like wave; the cursor pushes a ripple through it. */
export default function AsciiWave({ className = '', amp = 0.22, mid = 0.5, band = 0.34, dense = false }: { className?: string; amp?: number; mid?: number; band?: number; dense?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, w = 0, h = 0, dpr = 1
    const mouse = { x: -1e4, y: -1e4, t: 0 }
    const CW = dense ? 9 : 11, CH = 13
    const fit = () => {
      dpr = Math.min(devicePixelRatio || 1, 2)
      w = c.clientWidth; h = c.clientHeight
      c.width = w * dpr; c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `600 12px ui-monospace, Menlo, monospace`
      ctx.textBaseline = 'top'
    }
    fit()
    const ro = new ResizeObserver(fit); ro.observe(c)
    const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.t = performance.now() }
    window.addEventListener('pointermove', move)
    const draw = (now: number) => {
      const t = now / 1000
      ctx.clearRect(0, 0, w, h)
      const cols = Math.ceil(w / CW), rows = Math.ceil(h / CH)
      for (let i = 0; i < cols; i++) {
        const x = i * CW, u = i / cols
        // a calm, market-like curve: two slow waves plus a little noise
        const centre = mid + amp * (0.6 * Math.sin(u * 5.2 + t * 0.35) + 0.4 * Math.sin(u * 11.7 - t * 0.6)) * (0.35 + 0.65 * Math.abs(u - 0.5) * 2)
        let half = band * (0.55 + 0.45 * Math.abs(u - 0.5) * 2) + 0.03 * Math.sin(i * 1.7 + t * 2)
        const dx = x - mouse.x, near = Math.exp(-(dx * dx) / 9000) * Math.max(0, 1 - (now - mouse.t) / 1800)
        half += near * 0.12
        const top = (centre - half / 2) * h, bot = (centre + half / 2) * h
        for (let r = 0; r < rows; r++) {
          const y = r * CH
          if (y < top - CH * 3 || y > bot + CH * 2) continue
          let ch: string, col: string
          if (y < top - CH * 1.5) { ch = '·'; col = 'rgba(132,204,22,.55)' }
          else if (y < top) { ch = ':'; col = 'rgba(190,120,255,.75)' }
          else if (y > bot) { ch = '.'; col = 'rgba(132,204,22,.45)' }
          else { ch = (i + r) % 3 ? '|' : '‖'; const k = (y - top) / Math.max(1, bot - top); col = `rgba(${40 + 30 * k},${70 + 40 * k},255,${0.95 - 0.35 * Math.abs(k - 0.5)})` }
          ctx.fillStyle = col
          ctx.fillText(ch, x, y)
        }
      }
      if (!reduce) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('pointermove', move) }
  }, [amp, mid, band, dense])
  return <canvas ref={ref} aria-hidden className={`pointer-events-none block h-full w-full ${className}`} />
}
