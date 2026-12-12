'use client'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { addRecent } from './recent'

export type Method = 'FIFO' | 'LIFO' | 'HIFO'
const okey = (a: string) => `basis:overrides:${a.toLowerCase()}`
const mkey = 'basis:method'

/** Overrides and method live in this browser only. The server stores nothing user-specific. */
export function useStatement(address: string) {
  const [overrides, setOverrides] = useState<Record<string, { costUsd: number }>>({})
  const [method, setMethodState] = useState<Method>('FIFO')
  const [ready, setReady] = useState(false)
  useEffect(() => {
    try { setOverrides(JSON.parse(localStorage.getItem(okey(address)) || '{}')) } catch {}
    const m = localStorage.getItem(mkey); if (m === 'FIFO' || m === 'LIFO' || m === 'HIFO') setMethodState(m)
    setReady(true)
  }, [address])
  const setMethod = (m: Method) => { setMethodState(m); localStorage.setItem(mkey, m) }
  const setOverride = useCallback((lotId: string, costUsd: number | null) => {
    setOverrides(o => {
      const n = { ...o }; if (costUsd == null) delete n[lotId]; else n[lotId] = { costUsd }
      localStorage.setItem(okey(address), JSON.stringify(n)); return n
    })
  }, [address])
  const q = useQuery({
    queryKey: ['stmt', address.toLowerCase(), method, overrides], enabled: ready, placeholderData: p => p,
    queryFn: async () => {
      const r = await fetch(`/api/wallet/${address}?method=${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ overrides }) })
      const j = await r.json(); if (!r.ok) throw new Error(j.error)
      addRecent(address, j.positions?.reduce((a: number, p: any) => a + (p.value ?? 0), 0) ?? null)
      return j
    },
  })
  return { ...q, method, setMethod, overrides, setOverride }
}
