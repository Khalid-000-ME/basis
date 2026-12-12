'use client'
import { useEffect, useRef } from 'react'

// A cube that rotates, splits into 8 (a 1→8 split) and merges back, drawn in ASCII.
const SHADE = '.:-=+*#%@'
const FACES: [number[], number[], number[]][] = [
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, 1, 0]],
  [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
]
const ease = (x: number) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2

export default function AsciiBackdrop() {
  const ref = useRef<HTMLPreElement>(null)
  useEffect(() => {
    const el = ref.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const W = 120, H = 50, L = [-0.4, 0.7, -0.6]
    const ln = Math.hypot(...L); L.forEach((v, i) => (L[i] = v / ln))
    let raf = 0, last = 0
    const t0 = performance.now()
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (now - last < 40) return
      last = now
      const t = (now - t0) / 1000
      const cyc = (t % 7) / 7
      const k = cyc < 0.15 ? 0 : cyc < 0.4 ? ease((cyc - 0.15) / 0.25) : cyc < 0.7 ? 1 : cyc < 0.95 ? 1 - ease((cyc - 0.7) / 0.25) : 0
      const A = t * 0.5, B = t * 0.33
      const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B)
      const rot = (x: number, y: number, z: number) => {
        const x1 = x * cA + z * sA, z1 = -x * sA + z * cA
        const y2 = y * cB - z1 * sB, z2 = y * sB + z1 * cB
        return [x1, y2, z2]
      }
      const out = new Array(W * H).fill(' '), zb = new Float32Array(W * H)
      const cubes: [number, number, number, number][] = k === 0 ? [[0, 0, 0, 1]] : []
      if (k > 0) for (const dx of [-1, 1]) for (const dy of [-1, 1]) for (const dz of [-1, 1]) {
        const off = 0.5 + 0.55 * k
        cubes.push([dx * off, dy * off, dz * off, 0.5 - 0.06 * k])
      }
      for (const [cx, cy, cz, h] of cubes) {
        const step = 0.045 / Math.max(h, 0.4)
        for (const [n, u, v] of FACES) {
          const [nx, ny, nz] = rot(n[0], n[1], n[2])
          const lum = nx * L[0] + ny * L[1] + nz * L[2]
          if (nz > 0.15) continue
          for (let a = -1; a <= 1; a += step) for (let b = -1; b <= 1; b += step) {
            const px = cx + h * (n[0] + a * u[0] + b * v[0])
            const py = cy + h * (n[1] + a * u[1] + b * v[1])
            const pz = cz + h * (n[2] + a * u[2] + b * v[2])
            const [x, y, z] = rot(px, py, pz)
            const D = 1 / (z + 6)
            const sx = Math.floor(W / 2 + 70 * D * x), sy = Math.floor(H / 2 - 32 * D * y)
            if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue
            const o = sx + W * sy
            if (D > zb[o]) {
              zb[o] = D
              const edge = Math.abs(a) > 0.92 || Math.abs(b) > 0.92
              out[o] = edge ? '#' : SHADE[Math.max(0, Math.min(SHADE.length - 1, Math.floor((lum * 0.5 + 0.5) * (SHADE.length - 1))))]
            }
          }
        }
      }
      let s = ''
      for (let r = 0; r < H; r++) s += out.slice(r * W, r * W + W).join('') + '\n'
      el.textContent = s
      if (reduce) cancelAnimationFrame(raf)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <pre ref={ref} aria-hidden className="ascii" />
}
