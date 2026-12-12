'use client'
import { useEffect, useRef } from 'react'

const CHARS = '.,-~:;=!*#$@'

export default function AsciiBackdrop() {
  const ref = useRef<HTMLPreElement>(null)
  useEffect(() => {
    const el = ref.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const W = 110, H = 44
    let A = 0.6, B = 0.2, raf = 0, last = 0
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame)
      if (t - last < 40) return
      last = t
      const out = new Array(W * H).fill(' '), z = new Array(W * H).fill(0)
      const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B)
      for (let j = 0; j < 6.28; j += 0.06) {
        const cj = Math.cos(j), sj = Math.sin(j)
        for (let i = 0; i < 6.28; i += 0.02) {
          const ci = Math.cos(i), si = Math.sin(i)
          const h = cj + 2, D = 1 / (si * h * sA + sj * cA + 5), tt = si * h * cA - sj * sA
          const x = Math.floor(W / 2 + 60 * D * (ci * h * cB - tt * sB))
          const y = Math.floor(H / 2 + 24 * D * (ci * h * sB + tt * cB))
          const o = x + W * y
          const N = Math.floor(8 * ((sj * sA - si * cj * cA) * cB - si * cj * sA - sj * cA - ci * cj * sB))
          if (y >= 0 && y < H && x >= 0 && x < W && D > z[o]) { z[o] = D; out[o] = CHARS[Math.max(0, N)] }
        }
      }
      let s = ''
      for (let k = 0; k < H; k++) s += out.slice(k * W, k * W + W).join('') + '\n'
      el.textContent = s
      A += 0.035; B += 0.018
      if (reduce) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <pre ref={ref} aria-hidden className="ascii" />
}
