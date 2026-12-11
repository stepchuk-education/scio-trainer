import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useGames } from '../../../lib/hooks'
import { reviewWord } from '../../../lib/repo'
import { canSpeak, playWord } from '../../../lib/speech'
import type { GameSession } from '../../../lib/types'
import { setUiSound, uiSoundOn } from '../../../ui/tick'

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
    if (s.current === 3 || s.current === 5) { buzz('big'); sfx('combo') }
    else { buzz('ok'); sfx('ok') }
    return base * multOf(s.current)
  }
  const miss = () => { s.current = 0; setStreak(0); buzz('no'); sfx('no') }
  return { streak, mult: multOf(streak), best, hit, miss }
}

/** The streak: a flame that grows with the run, plus the multiplier once it kicks in. */
export function ComboBadge({ streak }: { streak: number }) {
  const mult = multOf(streak)
  if (streak < 2) return <span className="inline-block w-8" />
  return (
    <span key={streak} className="bump inline-flex items-center gap-1">
      <span className={`inline-block ${mult === 3 ? 'flame text-2xl' : mult === 2 ? 'flame text-xl' : 'text-base'}`}>🔥</span>
      <span className="text-xs font-black tabular-nums">{streak}</span>
      {mult > 1 && <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-black ${mult === 3 ? 'bg-orange text-ink' : 'bg-matcha text-ink'}`}>×{mult}</span>}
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
            {(canSpeak() || m.wordId) && <button onClick={() => playWord({ id: m.wordId ?? m.key, en: m.en, pack: m.wordId ? undefined : 'mine' })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line" aria-label={`Listen: ${m.en}`}>🔊</button>}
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

/* ---------- sound ---------- */

const SND = 'scio.gameSound'
export const gameSoundOn = () => localStorage.getItem(SND) !== '0'
export const setGameSound = (on: boolean) => localStorage.setItem(SND, on ? '1' : '0')
let sctx: AudioContext | null = null

type Sfx = 'ok' | 'no' | 'combo' | 'tick' | 'tock' | 'end' | 'coin' | 'flip'
/** Tiny synthesized sounds (no files): blips for answers, ticks for the last seconds, a buzzer at zero. */
export function sfx(kind: Sfx) {
  if (!uiSoundOn() || !gameSoundOn() || typeof window === 'undefined') return
  try {
    sctx ??= new AudioContext()
    if (sctx.state === 'suspended') void sctx.resume()
    const c = sctx, t = c.currentTime
    const tone = (f: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine', f2?: number) => {
      const o = c.createOscillator(), g = c.createGain()
      o.type = type; o.frequency.setValueAtTime(f, t + at)
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + at + dur)
      g.gain.setValueAtTime(0.0001, t + at)
      g.gain.exponentialRampToValueAtTime(vol, t + at + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + at + dur)
      o.connect(g).connect(c.destination); o.start(t + at); o.stop(t + at + dur + 0.02)
    }
    if (kind === 'ok') { tone(660, 0, 0.09, 0.08); tone(990, 0.07, 0.12, 0.07) }
    if (kind === 'coin') { tone(1320, 0, 0.06, 0.05, 'triangle'); tone(1760, 0.05, 0.1, 0.05, 'triangle') }
    if (kind === 'combo') { tone(660, 0, 0.08, 0.08); tone(880, 0.07, 0.08, 0.08); tone(1320, 0.14, 0.16, 0.08) }
    if (kind === 'no') tone(220, 0, 0.22, 0.09, 'sawtooth', 140)
    if (kind === 'tick') tone(1200, 0, 0.04, 0.06, 'square')
    if (kind === 'tock') { tone(1600, 0, 0.05, 0.1, 'square'); tone(80, 0, 0.12, 0.25, 'sine') } // last 5 s: tick + heartbeat thump
    if (kind === 'end') { tone(440, 0, 0.25, 0.1, 'square'); tone(330, 0.22, 0.45, 0.1, 'square') }
    if (kind === 'flip') tone(520 + Math.random() * 200, 0, 0.05, 0.05, 'triangle')
  } catch { /* audio not available */ }
}

export function SoundToggle() {
  const [on, setOn] = useState(gameSoundOn() && uiSoundOn())
  return (
    <button onClick={() => { if (!on) setUiSound(true); setGameSound(!on); setOn(!on) }} className="grid h-9 w-9 place-items-center rounded-full border border-line text-sm" aria-label={on ? 'Mute game sounds' : 'Unmute game sounds'} title={on ? 'Sound on' : 'Sound off'}>
      {on ? '🔊' : '🔇'}
    </button>
  )
}

/* ---------- score counter + flying points ---------- */

/** The big score: digits roll up to the new value and the counter bumps when points land. */
export function ScoreCounter({ value, k, tone = 'orange' }: { value: number; k: number; tone?: 'orange' | 'matcha' | 'snow' }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const a = from.current, b = value, t0 = performance.now()
    if (a === b) return
    let raf = 0
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 450)
      setShown(Math.round(a + (b - a) * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf = requestAnimationFrame(step); else from.current = b
    }
    raf = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(raf); from.current = b }
  }, [value])
  const bg = tone === 'matcha' ? 'bg-matcha text-ink' : tone === 'snow' ? 'bg-[#dfe9f2] text-ink' : 'bg-orange text-ink'
  return (
    <span data-score-counter key={k} className={`${k ? 'bump' : ''} inline-flex min-w-16 items-center justify-center rounded-2xl px-3 py-1 text-2xl font-black tabular-nums shadow-sm md:text-3xl ${bg}`}>
      {shown}
    </span>
  )
}

/**
 * Points fly from where she answered into the score counter (Web Animations, no state).
 * label: what flies — “+20”, a snowflake, a flame, the affix tile… Each game picks its own.
 */
export function flyToScore(from: Element | { x: number; y: number } | null, label: string, cls = 'bg-orange text-ink', onLand?: () => void) {
  const target = document.querySelector('[data-score-counter]')
  if (!from || !target || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { onLand?.(); return }
  const a = 'getBoundingClientRect' in from ? (() => { const r = from.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })() : from
  const r = target.getBoundingClientRect()
  const b = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  const el = document.createElement('div')
  el.textContent = label
  el.className = `pointer-events-none fixed left-0 top-0 z-[70] rounded-full px-2.5 py-0.5 text-lg font-black shadow-lg ${cls}`
  document.body.appendChild(el)
  const mid = { x: (a.x + b.x) / 2 + (Math.random() * 80 - 40), y: Math.min(a.y, b.y) - 80 }
  const anim = el.animate([
    { transform: `translate(${a.x}px, ${a.y}px) translate(-50%, -50%) scale(.6)`, opacity: 0 },
    { transform: `translate(${a.x}px, ${a.y - 24}px) translate(-50%, -50%) scale(1.25)`, opacity: 1, offset: 0.18 },
    { transform: `translate(${mid.x}px, ${mid.y}px) translate(-50%, -50%) scale(1.1)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(.5)`, opacity: 0.2 },
  ], { duration: 720, easing: 'cubic-bezier(.4,0,.6,1)' })
  anim.onfinish = () => { el.remove(); sfx('coin'); onLand?.() }
}

/** Score that only goes up when the flying points land, so the counter jumps at the right moment. */
export function useScore() {
  const [value, setValue] = useState(0)
  const [k, setK] = useState(0)
  const total = useRef(0)
  const add = (pts: number, from: Element | { x: number; y: number } | null, label: string, cls?: string) => {
    total.current += pts
    flyToScore(from, label, cls, () => { setValue((v) => v + pts); setK((n) => n + 1) })
  }
  return { value, k, total, add }
}

/* ---------- dramatic countdown ---------- */

/** Big ring timer. Last 10 s: orange, pulsing, ticking; last 5 s: louder with a heartbeat; buzzer at 0. */
export function BigTimer({ left, total }: { left: number; total: number }) {
  const prev = useRef(left)
  useEffect(() => {
    if (left === prev.current) return
    prev.current = left
    if (left <= 0) { sfx('end'); buzz('big') }
    else if (left <= 5) { sfx('tock'); buzz('ok') }
    else if (left <= 10) sfx('tick')
  }, [left])
  const R = 26, C = 2 * Math.PI * R
  const hot = left <= 10
  return (
    <div key={hot ? left : 'calm'} className={`relative grid h-16 w-16 place-items-center md:h-20 md:w-20 ${hot ? 'bump' : ''}`}>
      <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90">
        <circle cx="30" cy="30" r={R} fill="none" stroke="currentColor" strokeWidth="5" className="text-grey-200 dark:text-ink-800" />
        <circle cx="30" cy="30" r={R} fill="none" strokeWidth="5" strokeLinecap="round" stroke={hot ? '#e5484d' : 'var(--color-orange)'}
          strokeDasharray={C} strokeDashoffset={C * (1 - left / total)} style={{ transition: 'stroke-dashoffset 1s linear' }} />
      </svg>
      <span className={`text-2xl font-black tabular-nums md:text-3xl ${hot ? 'text-[#e5484d]' : ''}`}>{left}</span>
    </div>
  )
}
