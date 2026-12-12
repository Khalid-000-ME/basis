'use client'
const KEY = 'basis:recent'
export type Recent = { address: string; at: number; value?: number | null }
export const getRecent = (): Recent[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export const addRecent = (address: string, value?: number | null) => {
  const a = address.toLowerCase()
  const list = [{ address: a, at: Date.now(), value }, ...getRecent().filter(r => r.address !== a)].slice(0, 6)
  localStorage.setItem(KEY, JSON.stringify(list))
}
export const removeRecent = (address: string) => localStorage.setItem(KEY, JSON.stringify(getRecent().filter(r => r.address !== address.toLowerCase())))
