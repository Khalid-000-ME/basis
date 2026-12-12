'use client'
import { useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Chat, { type Turn } from './Chat'

type Thread = { id: string; title: string; turns: Turn[]; updatedAt: number }
const KEY = 'basis:chats'
const newThread = (): Thread => ({ id: Math.random().toString(36).slice(2, 10), title: 'New chat', turns: [], updatedAt: Date.now() })
const titleOf = (turns: Turn[]) => {
  const q = turns.find(t => t.role === 'user')?.content ?? 'New chat'
  return q.replace(/0x[a-fA-F0-9]{40}/g, m => `${m.slice(0, 6)}…${m.slice(-4)}`).slice(0, 48)
}
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000)
  return m < 1 ? 'now' : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`
}

export default function ChatApp() {
  const [threads, setThreads] = useState<Thread[]>([])
  const [active, setActive] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const params = useSearchParams(), router = useRouter()
  const [auto, setAuto] = useState<string>()
  useEffect(() => { setCollapsed(localStorage.getItem('basis:sidebar') === 'closed') }, [])
  const toggle = () => setCollapsed(c => { localStorage.setItem('basis:sidebar', c ? 'open' : 'closed'); return !c })

  useEffect(() => {
    let list: Thread[] = []
    try { list = JSON.parse(localStorage.getItem(KEY) || '[]') } catch {}
    try { // bring over the single chat from the earlier version
      const old = JSON.parse(localStorage.getItem('basis:chat') || '[]')
      if (old.length && !list.length) list = [{ ...newThread(), turns: old, title: titleOf(old) }]
      localStorage.removeItem('basis:chat')
    } catch {}
    list = list.map(t => ({ ...t, turns: t.turns.filter(x => !x.pending) }))
    const q = params.get('q')
    if (q) { const t = newThread(); list = [t, ...list.filter(x => x.turns.length)]; setAuto(q); router.replace('/ask') }
    if (!list.length) list = [newThread()]
    setThreads(list); setActive(list[0].id); setReady(true)
  }, [])
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(threads.slice(0, 50))) }, [threads, ready])

  const cur = threads.find(t => t.id === active)
  const sorted = useMemo(() => [...threads].sort((a, b) => b.updatedAt - a.updatedAt), [threads])

  const setTurns = (f: (t: Turn[]) => Turn[]) => setThreads(ts => ts.map(t => {
    if (t.id !== active) return t
    const turns = f(t.turns)
    return { ...t, turns: turns.slice(-40), title: titleOf(turns), updatedAt: Date.now() }
  }))
  const create = () => {
    if (busy) return
    const empty = threads.find(t => !t.turns.length)
    if (empty) { setActive(empty.id); setOpen(false); return }
    const t = newThread(); setThreads(ts => [t, ...ts]); setActive(t.id); setOpen(false)
  }
  const remove = (id: string) => {
    if (busy && id === active) return
    setThreads(ts => {
      const rest = ts.filter(t => t.id !== id)
      const next = rest.length ? rest : [newThread()]
      if (id === active) setActive([...next].sort((a, b) => b.updatedAt - a.updatedAt)[0].id)
      return next
    })
  }

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[520px] gap-4">
      {/* Sidebar */}
      {collapsed ? (
        <aside className="hidden w-16 shrink-0 flex-col items-center gap-2 rounded-[2rem] bg-[color:var(--panel)] py-3 md:flex">
          <button onClick={toggle} className="grid h-10 w-10 place-items-center rounded-full hover:bg-[var(--chip)]" aria-label="Expand sidebar" title="Expand sidebar"><PanelIcon /></button>
          <button onClick={create} disabled={busy} className="grid h-10 w-10 place-items-center rounded-full bg-[color:var(--accent)] text-xl text-white" aria-label="New chat" title="New chat">+</button>
          <div className="mt-2 flex min-h-0 flex-1 flex-col items-center gap-1.5 overflow-y-auto">
            {sorted.map(t => (
              <button key={t.id} onClick={() => !busy && setActive(t.id)} title={t.title} aria-label={t.title}
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-semibold uppercase transition ${t.id === active ? 'bg-white text-black' : 'bg-[var(--chip)] text-[color:var(--muted)] hover:text-[color:var(--ink)]'}`}>{t.title.replace(/[^a-z0-9]/gi, '').slice(0, 1) || '·'}</button>
            ))}
          </div>
        </aside>
      ) : null}
      {open && <div className="fixed inset-0 z-20 bg-black/60 md:hidden" onClick={() => setOpen(false)} />}
      <aside className={`${open ? 'fixed bottom-4 left-4 top-20 z-30 flex w-[min(20rem,85vw)]' : 'hidden'} flex-col rounded-[2rem] bg-[color:var(--panel)] p-3 ${collapsed ? '' : 'md:static md:flex md:w-72 md:shrink-0'}`}>
        <div className="mb-3 flex items-center justify-between pl-3">
          <span className="text-sm font-medium">Chats</span>
          <button onClick={() => (open ? setOpen(false) : toggle())} className="grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--chip)]" aria-label="Collapse sidebar" title="Collapse sidebar"><PanelIcon /></button>
        </div>
        <button onClick={create} disabled={busy} className="btn press flex w-full items-center justify-center gap-2 py-3"><span className="text-lg leading-none">+</span> New chat</button>
        <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">
          {sorted.map(t => (
            <div key={t.id} className={`group flex items-center gap-2 rounded-2xl px-3 py-2.5 transition ${t.id === active ? 'bg-[var(--chip)]' : 'hover:bg-black/[.04]'}`}>
              <button onClick={() => { if (!busy) { setActive(t.id); setOpen(false) } }} className="min-w-0 flex-1 text-left">
                <div className="truncate text-sm">{t.title}</div>
                <div className="text-[11px] text-[color:var(--muted)]">{(n => `${n} message${n === 1 ? '' : 's'}`)(t.turns.filter(x => x.role === 'user').length)} · {ago(t.updatedAt)}</div>
              </button>
              <button onClick={() => remove(t.id)} aria-label={`Delete ${t.title}`} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[color:var(--muted)] opacity-0 transition hover:bg-red-400/15 hover:text-red-700 group-hover:opacity-100 focus:opacity-100">×</button>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-2xl bg-[var(--sunk)] px-3 py-2.5 text-[11px] text-[color:var(--muted)]">Saved in this browser only.</div>
      </aside>

      {/* Conversation */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[2rem] bg-[color:var(--panel)]">
        <header className="flex items-center gap-3 border-b rule px-5 py-3">
          <button onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--chip)] md:hidden" aria-label="Show chats"><PanelIcon /></button>
          {collapsed && <button onClick={toggle} className="hidden h-9 w-9 place-items-center rounded-full bg-[var(--chip)] md:grid" aria-label="Expand sidebar"><PanelIcon /></button>}
          <div className="min-w-0 flex-1 truncate text-sm font-medium">{cur?.title ?? 'New chat'}</div>
          <span className="pill hidden sm:inline-flex">Nemotron on NVIDIA NIM</span>
          <button onClick={create} disabled={busy} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--chip)] text-lg hover:bg-[var(--chip-hover)]" aria-label="New chat">+</button>
        </header>
        <div className="min-h-0 flex-1">
          {cur && <Chat key={cur.id} turns={cur.turns} setTurns={setTurns} busy={busy} setBusy={setBusy} autoSend={cur.id === threads[0]?.id ? auto : undefined} />}
        </div>
      </section>
    </div>
  )
}

function PanelIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M9 4v16" /></svg>
}
