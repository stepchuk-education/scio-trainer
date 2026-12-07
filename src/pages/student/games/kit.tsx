import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useGames } from '../../../lib/hooks'
import { reviewWord } from '../../../lib/repo'
import { speak, spoken, canSpeak } from '../../../lib/speech'
import type { GameSession } from '../../../lib/types'

/* Shared pieces that make every game feel like a game:
   combo multiplier, phone vibration, “escaped words” that come back, and a result screen with the personal best. */

/* ---------- combo ---------- */

export const multOf = (streak: number) => (streak >= 5 ? 3 : streak >= 3 ? 2 : 1)

/** 3 right in a row → ×2, 5 in a row → ×3. hit() returns the points for this answer. */
export function useCombo() {
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const s = useRef(0)
  const hit = (base = 10) => {
    s.current += 1
    setStreak(s.current)
    setBest((b) => Math.max(b, s.current))
    if (s.current === 3 || s.current === 5) buzz('big')
    else buzz('ok')
    return base * multOf(s.current)
  }
  const miss = () => { s.current = 0; setStreak(0); buzz('no') }
  return { streak, mult: multOf(streak), best, hit, miss }
}

export function ComboBadge({ streak }: { streak: number }) {
  const mult = multOf(streak)
  if (streak < 2) return <span className="inline-block w-16" />
  return (
    <span key={mult} className={`bump inline-flex w-16 items-center justify-center gap-1 rounded-full px-2 py-0.5 text-xs font-black ${mult === 3 ? 'bg-orange text-ink' : mult === 2 ? 'bg-matcha text-ink' : 'border border-line text-fg'}`}>
      {mult > 1 ? `×${mult}` : `${streak}🔥`}
    </span>
  )
}

/** “+20” that floats up from where she answered. */
export function FloatPoints({ pts, k }: { pts: number; k: number }) {
  if (!pts) return null
  return <span key={k} className="float-up absolute -top-2 right-2 text-lg font-black text-accent">+{pts}</span>
}

/* ---------- haptics ---------- */

export function buzz(kind: 'ok' | 'no' | 'big') {
  try { navigator.vibrate?.(kind === 'ok' ? 12 : kind === 'no' ? [30, 40, 30] : [15, 30, 15, 30, 40]) } catch { /* not supported */ }
}

/* ---------- escaped words ---------- */

export interface Escaped { key: string; en: string; ua?: string; wordId?: string; note?: string }

const ESC = 'scio.escaped'
/** Words she missed in games: the next game puts them first, so mistakes come back. */
export function rememberEscaped(ids: string[]) {
  if (!ids.length) return
  const cur = readEscaped()
  localStorage.setItem(ESC, JSON.stringify([...new Set([...ids, ...cur])].slice(0, 40)))
}
export function readEscaped(): string[] {
  try { return JSON.parse(localStorage.getItem(ESC) ?? '[]') as string[] } catch { return [] }
}
/** A word answered right in a later game is no longer “escaped”. */
export function forgiveEscaped(ids: string[]) {
  if (!ids.length) return
  const drop = new Set(ids)
  localStorage.setItem(ESC, JSON.stringify(readEscaped().filter((x) => !drop.has(x))))
}

/** Missed items return later in the same game: insert each miss a few steps ahead (once). */
export function requeue<T>(queue: T[], at: number, item: T, gap = 4): T[] {
  const q = [...queue]
  q.splice(Math.min(q.length, at + gap), 0, item)
  return q
}

function EscapedList({ sid, items }: { sid: string; items: Escaped[] }) {
  const [added, setAdded] = useState<Set<string>>(new Set())
  const uniq = [...new Map(items.map((m) => [m.key, m])).values()]
  if (!uniq.length) return null
  const add = (m: Escaped) => {
    if (!m.wordId || added.has(m.key)) return
    void reviewWord(sid, m.wordId, 'not_yet', 'en_ua')
    setAdded(new Set(added).add(m.key))
  }
  return (
    <div className="rounded-3xl border border-line p-4 text-left">
      <div className="flex items-baseline justify-between gap-2">
        <div className="eyebrow">{uniq.length === 1 ? 'The word that got away' : `${uniq.length} words that got away`}</div>
        <span className="hand text-lg text-accent">they’ll be back</span>
      </div>
      <p className="mt-1 text-xs text-muted" lang="uk">Вони з’являться першими в наступній грі. Not yet — ще й додасть слово в повторення.</p>
      <ul className="mt-3 divide-y divide-line">
        {uniq.map((m) => (
          <li key={m.key} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1">
              <b>{m.en}</b>{m.ua && <span className="text-sm text-muted" lang="uk"> — {m.ua}</span>}
              {m.note && <div className="text-xs text-muted" lang="uk">{m.note}</div>}
            </div>
            {canSpeak() && <button onClick={() => speak(spoken(m.en))} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line" aria-label={`Listen: ${m.en}`}>🔊</button>}
            {m.wordId && (
              <button onClick={() => add(m)} disabled={added.has(m.key)} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-bold ${added.has(m.key) ? 'border-transparent bg-matcha-100 text-ink' : 'border-line hover:border-fg'}`}>
                {added.has(m.key) ? 'Added ✓' : 'Not yet'}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- result screen ---------- */

function Confetti() {
  const bits = useMemo(() => Array.from({ length: 36 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.6, dur: 1.6 + Math.random() * 1.4,
    color: ['#FA841A', '#C8D96F', '#1a1a1a', '#ffffff'][i % 4],
  })), [])
  return <>{bits.map((b, i) => <span key={i} className="confetti-bit" style={{ left: `${b.left}vw`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s` }} />)}</>
}

/** Last attempts as small bars, the best one marked. */
function History({ past, score }: { past: GameSession[]; score: number }) {
  const runs = [...past.slice(-9).map((g) => g.score), score]
  const max = Math.max(1, ...runs)
  const bestIdx = runs.lastIndexOf(Math.max(...runs))
  if (runs.length < 2) return null
  return (
    <div className="mx-auto mt-6 max-w-sm">
      <div className="eyebrow mb-2 text-left">Your last {runs.length} tries</div>
      <div className="flex h-20 items-end gap-1.5">
        {runs.map((r, i) => (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
            <span className={`text-[10px] font-bold tabular-nums ${i === runs.length - 1 ? 'text-fg' : 'text-muted'}`}>{r}</span>
            <div className={`w-full rounded-t-md ${i === runs.length - 1 ? 'bg-orange' : i === bestIdx ? 'bg-matcha' : 'bg-grey-200 dark:bg-ink-800'}`} style={{ height: `${Math.max(6, (r / max) * 56)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted"><span>earlier</span><span>now</span></div>
    </div>
  )
}

export interface ResultProps {
  sid: string
  game: GameSession['game']
  startedAt: string
  score: number
  label: string
  big?: ReactNode
  lines?: ReactNode
  escaped?: Escaped[]
  bestCombo?: number
  onAgain: () => void
}

/** Game over: score, personal best (with confetti when beaten), last tries, words that got away. */
export function Result({ sid, game, startedAt, score, label, big, lines, escaped = [], bestCombo, onAgain }: ResultProps) {
  const games = useGames(sid)
  const past = games.filter((g) => g.game === game && g.created_at < startedAt).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const prevBest = past.length ? Math.max(...past.map((g) => g.score)) : null
  const newBest = prevBest !== null && score > prevBest
  const first = prevBest === null
  useEffect(() => { if (newBest) buzz('big') }, [newBest])
  return (
    <div className="pop my-auto py-6 text-center">
      {newBest && <Confetti />}
      <div className="eyebrow">Game over</div>
      <div className="relative mx-auto mt-4 inline-block">
        <div className="h-display text-8xl tabular-nums">{big ?? score}</div>
        {newBest && <span className="hand absolute -right-16 -top-2 rotate-12 rounded-full bg-orange px-3 text-2xl text-ink shadow-lg">new best!</span>}
      </div>
      <div className="mt-2 font-bold uppercase tracking-wider">{label}</div>
      <div className="mt-2 text-sm text-muted">
        {first ? <span lang="uk">Перша гра — це твій рекорд, який треба побити.</span>
          : newBest ? <span lang="uk">Попередній рекорд — {prevBest}. Побила на {score - prevBest!}.</span>
            : <span>Personal best: <b className="text-fg">{prevBest}</b> <span lang="uk">· до рекорду {prevBest! - score + 1}</span></span>}
        {bestCombo !== undefined && bestCombo >= 3 && <span> · best streak <b className="text-fg">{bestCombo}</b></span>}
      </div>
      {lines && <div className="mt-4">{lines}</div>}
      <History past={past} score={score} />
      {escaped.length > 0 && <div className="mx-auto mt-6 max-w-md"><EscapedList sid={sid} items={escaped} /></div>}
      <div className="mt-8 flex justify-center gap-3">
        <button className="btn btn-primary" onClick={onAgain} autoFocus>Play again</button>
        <Link to="/play" className="btn btn-ghost">Other games</Link>
      </div>
    </div>
  )
}

/** Touch-first device (phone/tablet): controls adapt, the game stays the same. */
export const isTouch = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
