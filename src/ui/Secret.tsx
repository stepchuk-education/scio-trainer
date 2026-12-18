import { useActiveTime } from './useActiveTime'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../app/session'
import { useAccess, useTheoryMarks } from '../lib/hooks'
import { markTheory, viewTheory } from '../lib/repo'
import { secretWeek, STATUS_UI } from '../lib/theory'
import { secretById, type Secret } from '../content/secrets'
import { Explain } from './Explain'
import { ink } from './Ink'
import type { TheoryStatus } from '../lib/types'

/** A secret as a scheme: the idea, numbered steps, an example and the trap. */
export function SecretView({ s, compact }: { s: Secret; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <div className={`rounded-3xl bg-fg text-bg ${compact ? 'p-4' : 'p-5 md:p-6'}`}>
        <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Remember</div>
        <div className={`mt-1 font-bold leading-snug ${compact ? 'text-lg' : 'text-xl md:text-2xl'} [&_b]:!text-orange [&_mark]:!bg-orange`}><Explain text={s.idea} lead={false} /></div>
      </div>
      <ol className="flex flex-col gap-2">
        {s.steps.map((st, k) => (
          <li key={k} className="flex items-start gap-3 rounded-2xl border border-line p-3">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-orange text-sm font-black text-ink">{k + 1}</span>
            <div className="min-w-0">
              <div className="font-black">{st.h}</div>
              <div className="text-sm [&_p]:!text-sm"><Explain text={st.t} lead={false} /></div>
            </div>
          </li>
        ))}
      </ol>
      {s.example && (
        <div className="rounded-2xl border border-line bg-[#fffdf7] p-4 text-ink">
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-70" lang="uk">{s.example.label}</div>
          <ul className="mt-2 flex flex-col gap-1.5 text-[15px] font-semibold leading-relaxed">{s.example.lines.map((l, k) => <li key={k}>{ink(l)}</li>)}</ul>
        </div>
      )}
      {s.trap && (
        <div className="rounded-2xl border-2 border-orange p-3 text-sm font-semibold" lang="uk">
          <span className="mr-1 font-black text-accent">⚠ Trap:</span>{s.trap}
        </div>
      )}
    </div>
  )
}

/** “How is this topic for you?” — the student’s own mark; also counts the opening of the page. */
export function SelfMark({ topic, onMarked, track = true }: { topic: string; onMarked?: (s: TheoryStatus) => void; track?: boolean }) {
  const { profile } = useSession()
  const sid = profile!.id
  const marks = useTheoryMarks(sid)
  const cur = marks.get(topic)?.status ?? null
  useEffect(() => { if (track) void viewTheory(sid, topic) }, [sid, topic, track])
  useActiveTime(sid, topic, track)
  return (
    <div className="rounded-3xl border border-line p-4">
      <div className="text-sm font-bold">How is this topic for you? <span className="font-semibold text-muted" lang="uk">· Як тобі ця тема? Викладач бачить твою відмітку.</span></div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {/* a second tap on the chosen mark keeps it (it used to clear it: a double tap left the topic unmarked) */}
        {(Object.keys(STATUS_UI) as TheoryStatus[]).map((s) => {
          const u = STATUS_UI[s]
          const on = cur === s
          return (
            <button key={s} onClick={() => { if (on) return; void markTheory(sid, topic, s); onMarked?.(s) }}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-2 py-2.5 text-center transition ${on ? `${u.cls} ring-2 ring-fg` : 'border border-line hover:bg-grey-200 dark:hover:bg-ink-800'}`}>
              <span className="text-lg font-black leading-none">{u.icon}</span>
              <span className="text-xs font-black leading-tight">{u.en}</span>
              <span className="text-[10px] font-semibold leading-tight opacity-80" lang="uk">{u.ua}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ───────── “Secret before you start”: shown before a trainer until she marks it “Got it” ───────── */

export function useSecretIntro(ids: string[]): { node: ReactNode; button: ReactNode } {
  const { profile } = useSession()
  const sid = profile!.id
  const acc = useAccess(sid, profile!.role === 'teacher')
  const marks = useTheoryMarks(sid)
  const key = `scio.secretSeen.${ids.join(',')}`
  const secrets = useMemo(() => ids.map(secretById).filter((s): s is Secret => !!s && acc.isOpen(secretWeek(s))), [ids.join(','), acc.cur, acc.unlocked.size]) // eslint-disable-line react-hooks/exhaustive-deps
  const pending = secrets.filter((s) => marks.get(`secret:${s.id}`)?.status !== 'got')
  const nav = useNavigate()
  // the list is frozen while the window is open, so marking “Got it” doesn't make it jump
  const [shown, setShown] = useState<Secret[] | null>(null)
  const [auto, setAuto] = useState(false)
  const [idx, setIdx] = useState(0)

  // auto-open once per session while something is not “got”; wait a moment for marks to load
  useEffect(() => {
    if (auto) return
    const t = setTimeout(() => {
      setAuto(true)
      if (pending.length && !sessionStorage.getItem(key)) setShown(pending)
    }, 300)
    return () => clearTimeout(t)
  }, [pending.length, auto, key]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = shown ?? []
  const s = list[Math.min(idx, list.length - 1)]
  const close = () => { sessionStorage.setItem(key, '1'); setShown(null); setIdx(0) }

  useEffect(() => {
    if (!shown) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    window.addEventListener('keydown', h, true)
    return () => window.removeEventListener('keydown', h, true)
  })

  const button = secrets.length ? (
    <button onClick={() => { setIdx(0); setShown(pending.length ? pending : secrets) }} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-black" title="Strategy secrets for this task">💡 Secret{pending.length ? ` · ${pending.length}` : ''}</button>
  ) : null

  const node = shown && s ? (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/30 p-3 backdrop-blur-md md:items-center" onClick={close}>
      <div className="pop flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between gap-3 bg-orange px-5 py-3 text-ink">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">💡 Secret before you start{list.length > 1 ? ` · ${Math.min(idx, list.length - 1) + 1} of ${list.length}` : ''}</div>
            <div className="h-title truncate text-xl">{s.title}</div>
            <div className="truncate text-xs font-semibold" lang="uk">{s.ua}</div>
          </div>
          <button onClick={close} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <SecretView s={s} compact />
          <div className="mt-4"><SelfMark key={s.id} topic={`secret:${s.id}`} /></div>
        </div>
        <div className="safe-bottom flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <button className="text-xs font-bold underline" onClick={() => { close(); nav(`/train/secret/${s.id}`) }}>Open as a page</button>
          {idx < list.length - 1
            ? <button className="btn btn-dark !px-6" onClick={() => setIdx(idx + 1)}>Next secret →</button>
            : <button className="btn btn-dark !px-8" onClick={close} autoFocus>Start →</button>}
        </div>
      </div>
    </div>
  ) : null

  return { node, button }
}
