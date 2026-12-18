import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { checkTyped, shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target, pickWords } from './gamePool'
import { GameShell } from './GameShell'
import { ComboBadge, Result, ScoreCounter, useScore, buzz, forgiveEscaped, isTouch, rememberEscaped, requeue, useCombo } from './kit'

/* Word Snow: the Ukrainian word is on the sign, English words fall like snowflakes.
   Catch the right one before it melts. Laptop: you can also type it — a typed catch counts double.
   3 lives (a life goes when the right flake melts); the snow gets faster every 5 catches. */

const LIVES = 3
const LIMIT = 120 // seconds
const FLAKES = 4

export default function WordSnow() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? pickWords(pool, 40, 60) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  if (words.length < FLAKES + 1) return <GameShell title="Word Snow"><p className="my-auto text-center text-muted" lang="uk">Ще замало слів — відкрий перший набір у Words.</p></GameShell>
  return <Snow key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

/** speed: × the fall time; sway: seconds per swing; amp: px; spin: degrees — every flake its own, so they never move in step */
interface Flake { id: string; text: string; x: number; delay: number; correct: boolean; speed: number; sway: number; amp: number; spin: number; phase: number }

function makeWave(order: Word[], n: number, all: Word[]): { w: Word; flakes: Flake[] } {
  const w = order[n % order.length]
  const t = target(w)
  const others = shuffle(all.filter((x) => x.id !== w.id && target(x) !== t && x.ua !== w.ua)).slice(0, FLAKES - 1)
  const lanes = shuffle([0, 1, 2, 3].slice(0, FLAKES))
  const slots = shuffle([0, 1, 2, 3].slice(0, FLAKES)) // each flake starts at its own moment, so they never sit side by side
  const flakes = [w, ...others].map((x, k) => ({
    id: `${n}-${x.id}`, text: target(x), correct: k === 0,
    x: 21 + lanes[k] * (58 / (FLAKES - 1)), // centre of its lane, % (21…79, so long words stay inside)
    delay: 0.2 + slots[k] * 1.15 + Math.random() * 0.15,
    speed: 0.88 + Math.random() * 0.24, // small spread, so a faster flake does not run into a slower neighbour
    sway: 1.8 + Math.random() * 2.4,
    amp: (6 + Math.random() * 16) * (Math.random() < 0.5 ? -1 : 1),
    spin: (Math.random() * 10 - 5),
    phase: -Math.random() * 4,
  }))
  return { w, flakes }
}

function Snow({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const touch = isTouch()
  const [order, setOrder] = useState(words)
  const [n, setN] = useState(0)
  const [wave, setWave] = useState(() => makeWave(words, 0, words))
  const [started, setStarted] = useState(false)
  const [startedAt, setStartedAt] = useState('')
  const [lives, setLives] = useState(LIVES)
  const [points, setPoints] = useState(0)
  const [caught, setCaught] = useState(0)
  const [typed, setTyped] = useState(0)
  const [missed, setMissed] = useState<Word[]>([])
  const [hits, setHits] = useState<string[]>([])
  const [gone, setGone] = useState<Record<string, 'hit' | 'wrong'>>({})
  const [banner, setBanner] = useState<{ text: string; ok: boolean } | null>(null)
  const [val, setVal] = useState('')
  const combo = useCombo()
  const shown = useScore()
  const busy = useRef(false)
  const saved = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  // at most 2 minutes (or 3 lives): a short round, then another game
  const [secLeft, setSecLeft] = useState(LIMIT)
  useEffect(() => {
    if (!started) return
    const t = setInterval(() => setSecLeft(Math.max(0, LIMIT - Math.round((Date.now() - Date.parse(startedAt)) / 1000))), 500)
    return () => clearInterval(t)
  }, [started, startedAt])
  const over = started && (lives <= 0 || secLeft <= 0)
  const level = Math.floor(caught / 5)
  const fallS = Math.max(3.2, 7.5 * Math.pow(0.88, level)) // seconds from top to bottom

  useEffect(() => {
    if (over && !saved.current) {
      saved.current = true
      const ids = missed.map((m) => m.id)
      rememberEscaped(ids); forgiveEscaped(hits.filter((h) => !ids.includes(h)))
      void saveGame(sid, 'snow', points, Math.max(points, (caught + missed.length) * 30), startedAt ? (Date.now() - Date.parse(startedAt)) / 1000 : 0)
    }
  }, [over, sid, points, caught, missed, hits])

  const next = (q: Word[] = order) => {
    const k = n + 1
    setTimeout(() => { setN(k); setWave(makeWave(q, k, words)); setGone({}); setVal(''); busy.current = false; setBanner(null) }, 450)
  }

  const catchIt = (byTyping: boolean) => {
    if (busy.current) return
    busy.current = true
    const pts = combo.hit(byTyping ? 20 : 10)
    setPoints((p) => p + pts); setCaught((c) => c + 1); if (byTyping) setTyped((t) => t + 1)
    // the caught snowflake itself flies into the score
    shown.add(pts, document.querySelector(`[data-flake="${wave.flakes[0].id}"]`), `❄ +${pts}`, 'bg-[#dfe9f2] text-ink')
    setHits((h) => [...h, wave.w.id])
    setGone((g) => ({ ...g, [wave.flakes[0].id]: 'hit' }))
    setBanner({ text: `+${pts}${byTyping ? ' · typed ×2' : ''}`, ok: true })
    next()
  }

  const tap = (f: Flake) => {
    if (busy.current || gone[f.id]) return
    if (f.correct) { catchIt(false); return }
    combo.miss()
    setGone((g) => ({ ...g, [f.id]: 'wrong' }))
  }

  const melted = (f: Flake) => {
    if (!f.correct || busy.current || !started || over) return
    busy.current = true
    buzz('no'); combo.miss()
    setLives((l) => l - 1)
    setBanner({ text: target(wave.w), ok: false })
    let q = order
    if (!missed.some((m) => m.id === wave.w.id)) { setMissed((m) => [...m, wave.w]); q = requeue(order, n, wave.w, 4); setOrder(q) }
    setTimeout(() => next(q), 500)
  }

  const onType = (v: string) => {
    setVal(v)
    if (!busy.current && v.trim().length >= 2 && checkTyped(v, wave.w.en)) catchIt(true)
  }

  const begin = () => { setStartedAt(new Date().toISOString()); setStarted(true); setTimeout(() => input.current?.focus(), 50) }

  if (over) {
    return (
      <GameShell title="Word Snow">
        <Result sid={sid} game="snow" startedAt={startedAt} score={points} label="points" onAgain={onAgain} bestCombo={combo.best}
          lines={<p className="font-semibold">{caught} caught{typed ? ` · ${typed} typed` : ''} · level {level + 1}</p>}
          escaped={missed.map((m) => ({ key: m.id, en: target(m), ua: m.ua, wordId: m.id }))} />
      </GameShell>
    )
  }

  if (!started) {
    return (
      <GameShell title="Word Snow">
        <div className="relative my-auto overflow-hidden py-10 text-center">
          <BgSnow />
          <div className="text-6xl">❄️</div>
          <p className="mt-4 text-lg font-semibold">Catch the right translation before it melts.</p>
          <p className="mx-auto max-w-md text-sm text-muted" lang="uk">
            Зверху — українське слово, падають англійські. {touch ? 'Тапай правильну сніжинку.' : 'Клікай правильну сніжинку або просто надрукуй слово — надруковане рахується ×2.'} Розтанула правильна — мінус життя. Кожні 5 слів сніг падає швидше.
          </p>
          <button className="btn btn-primary mt-8 !min-h-14 !px-10 text-lg" onClick={begin}>Let it snow</button>
        </div>
      </GameShell>
    )
  }

  return (
    <GameShell title="Word Snow" right={<span className="flex items-center gap-3"><span className="text-xs font-black tabular-nums opacity-70">⏱ {Math.floor(secLeft / 60)}:{String(secLeft % 60).padStart(2, '0')}</span><ComboBadge streak={combo.streak} /><span className="text-base">{'❄'.repeat(lives)}<span className="opacity-25">{'❄'.repeat(LIVES - lives)}</span></span><ScoreCounter value={shown.value} k={shown.k} tone="snow" /></span>}>
      <div className="mt-3 flex items-center justify-center gap-3">
        <div className={`rounded-2xl px-5 py-2 text-center transition-colors ${banner ? (banner.ok ? 'bg-matcha text-ink' : 'bg-orange text-ink') : 'bg-fg text-bg'}`}>
          {banner && !banner.ok ? <span className="h-title text-2xl md:text-3xl">it was: {banner.text}</span>
            : <span lang="uk" className="h-title text-2xl md:text-3xl">{wave.w.ua}</span>}
        </div>
      </div>
      <div className="relative mt-3 h-[58dvh] min-h-[22rem] touch-manipulation select-none overflow-hidden rounded-3xl border border-line bg-gradient-to-b from-transparent to-grey-200/40 dark:to-ink-800">
        <BgSnow />
        {wave.flakes.map((f) => (
          <div key={f.id} className="flake-fall -translate-x-1/2" style={{ left: `${f.x}%`, animationDuration: `${fallS * f.speed}s`, animationDelay: `${f.delay}s`, animationPlayState: gone[f.id] === 'hit' ? 'paused' : 'running' }}
            onAnimationEnd={(e) => { if (e.animationName === 'fall') melted(f) }}>
            <div className="flake-sway" style={{ animationDuration: `${f.sway}s`, animationDelay: `${f.phase}s`, ['--amp' as string]: `${f.amp}px`, ['--spin' as string]: `${f.spin}deg` } as React.CSSProperties}>
              <button data-flake={f.id} onPointerDown={() => tap(f)}
                className={`block max-w-[34vw] rounded-full border-2 px-3 py-2 text-center text-sm font-bold leading-tight shadow-md md:max-w-[13rem] md:px-4 md:text-lg ${gone[f.id] === 'hit' ? 'burst border-matcha bg-matcha text-ink' : gone[f.id] === 'wrong' ? 'melt border-orange-700 bg-orange-100 text-ink' : 'border-line bg-card hover:border-orange'}`}>
                ❄ {f.text}
              </button>
            </div>
          </div>
        ))}
      </div>
      {!touch && (
        <input ref={input} value={val} onChange={(e) => onType(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} autoCapitalize="off"
          className="field mt-3 text-center text-xl" placeholder="type the English word to catch it ×2" />
      )}
      <p className="mt-2 text-center text-xs text-muted">level {level + 1}</p>
    </GameShell>
  )
}

/** A few slow background flakes, just for mood. */
function BgSnow() {
  const dots = useMemo(() => Array.from({ length: 14 }, () => ({ left: Math.random() * 100, delay: -Math.random() * 12, dur: 9 + Math.random() * 8 })), [])
  return <div className="pointer-events-none absolute inset-0 text-fg">{dots.map((d, i) => <span key={i} className="bg-snow" style={{ left: `${d.left}%`, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }} />)}</div>
}
