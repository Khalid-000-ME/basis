import 'server-only'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'

// Node's built-in SQLite: zero-setup, file-backed, append-only caches. (PRD names Postgres+Prisma;
// the schema below is the same shape and ports 1:1 — chosen so the app runs with no database server.)
// Serverless hosts (Vercel) only allow writes under /tmp; the cache simply rebuilds there.
const DIR = process.env.BASIS_DATA_DIR || (process.env.VERCEL ? '/tmp/basis' : path.join(process.cwd(), '.data'))
fs.mkdirSync(DIR, { recursive: true })
const g = globalThis as unknown as { __basisDb?: DatabaseSync }
export const db = g.__basisDb ??= (() => {
  const d = new DatabaseSync(path.join(DIR, 'basis.sqlite'))
  d.exec(`
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS corporate_action (
      token TEXT NOT NULL, block INTEGER NOT NULL, tx TEXT NOT NULL,
      mult_before TEXT NOT NULL, mult_after TEXT NOT NULL, effective_at INTEGER NOT NULL,
      PRIMARY KEY (token, block));
    CREATE TABLE IF NOT EXISTS transfer (
      wallet TEXT NOT NULL, tx TEXT NOT NULL, log_index INTEGER NOT NULL, block INTEGER NOT NULL, ts INTEGER NOT NULL,
      token TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL, value TEXT NOT NULL, decimals INTEGER NOT NULL,
      PRIMARY KEY (wallet, tx, log_index));
    CREATE TABLE IF NOT EXISTS price_day (token TEXT NOT NULL, day INTEGER NOT NULL, usd REAL NOT NULL, PRIMARY KEY (token, day));
  `)
  return d
})()

export function kvGet<T>(k: string, maxAgeMs: number): T | null {
  const r = db.prepare('SELECT v, at FROM kv WHERE k = ?').get(k) as { v: string; at: number } | undefined
  return r && Date.now() - r.at < maxAgeMs ? JSON.parse(r.v) : null
}
export const kvSet = (k: string, v: unknown) => db.prepare('INSERT OR REPLACE INTO kv (k, v, at) VALUES (?, ?, ?)').run(k, JSON.stringify(v), Date.now())

/** Read-through cache, coalescing concurrent callers. */
const inflight = new Map<string, Promise<unknown>>()
export async function cached<T>(k: string, maxAgeMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = kvGet<T>(k, maxAgeMs); if (hit != null) return hit
  if (inflight.has(k)) return inflight.get(k) as Promise<T>
  const p = fn().then(v => { kvSet(k, v); return v }).finally(() => inflight.delete(k))
  inflight.set(k, p); return p
}
