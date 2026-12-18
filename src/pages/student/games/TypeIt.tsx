import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { checkTyped, normalize, wordRanges } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target, cue, pickWords } from './gamePool'
import { GameShell } from './GameShell'
import { ComboBadge, Result, ScoreCounter, forgiveEscaped, rememberEscaped, sfx, useCombo, useScore } from './kit'

/* Spell Check: the Ukrainian word, a row of letter tiles and a burning fuse.
   Type to fill the tiles; Enter flips them one by one — green where the letter is right, orange where it isn’t.
   Points: 10 × combo + a speed bonus from what’s left of the fuse. A hint opens the next tile (half points).
   The fuse burning out counts as a miss. Missed words come back once at the end. */

const N = 6 // short: ≈ 2 min — 15 min a day is several different games, not one long one
const FUSE = 20 // seconds per word

export default function TypeIt() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? pickWords(pool, N, 25) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  return <Typer key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

/** The spelling shown in tiles: the first alternative (“despite / in spite of” → “despite”). */
const tilesFor = (w: Word) => normalize(target(w).split(/[/,;]| or /)[0])

function Typer({ words: initial, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const [words, setWords] = useState(initial)
  const [startedAt] = useState(() => new Date().toISOString())
  const [points, setPoints] = useState(0)
  const combo = useCombo()
  const shown = useScore()
  const [i, setI] = useState(0)
  const [val, setVal] = useState('')
  const [state, setState] = useState<'ask' | 'ok' | 'no'>('ask')
  const [hint, setHint] = useState(0)
  const [score, setScore] = useState(0)
  const [misses, setMisses] = useState<Word[]>([])
  const [fuse, setFuse] = useState(FUSE)
  const [gain, setGain] = useState(0)
  const [t0] = useState(Date.now())
  const input = useRef<HTMLInputElement>(null)
  const tilesRef = useRef<HTMLDivElement>(null)
  const done = i >= words.length
  const w = words[i]
  const answer = w ? tilesFor(w) : ''

  // the fuse burns while she is answering
  useEffect(() => {
    if (done || state !== 'ask') return
    if (fuse <= 0) { check(true); return }
    const t = setTimeout(() => setFuse((f) => f - 1), 1000)
    if (fuse <= 5) sfx('tick')
    return () => clearTimeout(t)
  }, [fuse, state, done]) // eslint-disable-line react-hooks/exhaustive-deps

  const check = (timeout = false) => {
    if (state !== 'ask') return
    const ok = !timeout && checkTyped(val, w.en)
    if (ok) {
      const pts = combo.hit((hint ? 5 : 10) + Math.ceil(fuse / 2))
      setGain(pts); setState('ok'); setScore((s) => s + 1); setPoints((p) => p + pts)
      setTimeout(() => shown.add(pts, tilesRef.current, `✎ +${pts}`, 'bg-matcha text-ink'), answer.length * 60)
    } else {
      setState('no'); combo.miss(); setGain(0)
      if (!misses.some((m) => m.id === w.id)) { setMisses((m) => [...m, w]); setWords((ws) => [...ws, w]) }
    }
    // the tiles flip one after another
    for (let k = 0; k < answer.length; k++) setTimeout(() => sfx('flip'), k * 60)
  }

  const nextWord = () => {
    const ni = i + 1
    setI(ni); setVal(''); setState('ask'); setHint(0); setFuse(FUSE)
    if (ni >= words.length) {
      const missIds = misses.map((m) => m.id)
      rememberEscaped(missIds); forgiveEscaped(initial.filter((x) => !missIds.includes(x.id)).map((x) => x.id))
      void saveGame(sid, 'spell', points, initial.length * 40, (Date.now() - t0) / 1000)
    }
    setTimeout(() => input.current?.focus(), 0)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (state !== 'ask') { nextWord(); return }
    if (val.trim()) check()
  }

  const onType = (v: string) => {
    if (state !== 'ask') return
    const clean = v.toLowerCase().slice(0, answer.length + 3)
    if (clean.length > val.length) sfx('flip')
    setVal(clean)
  }

  const giveHint = () => {
    if (state !== 'ask') return
    const h = Math.min(answer.length - 1, hint + 1)
    setHint(h); setVal(answer.slice(0, h)); input.current?.focus()
  }

  if (done) {
    return (
      <GameShell title="Spell Check">
        <Result sid={sid} game="spell" startedAt={startedAt} score={points} label="points" onAgain={onAgain} bestCombo={combo.best}
          lines={<p className="font-semibold">{score}/{words.length} spelled right{misses.length === 0 ? ' · perfect ✓' : ''}</p>}
          escaped={misses.map((m) => ({ key: m.id, en: target(m), ua: m.ua, wordId: m.id }))} />
      </GameShell>
    )
  }

  const typed = state === 'ask' ? val : val.padEnd(answer.length, ' ')
  const reveal = state !== 'ask'
  return (
    <GameShell title="Spell Check" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><span className="text-muted">{Math.min(i + 1, words.length)}/{words.length}</span><ScoreCounter value={shown.value} k={shown.k} tone="matcha" /></span>}>
      <Fuse left={state === 'ask' ? fuse : 0} burning={state === 'ask'} />
      <form onSubmit={submit} className="my-auto flex flex-col items-center gap-6 py-6" onClick={() => input.current?.focus()}>
        <div className="text-center">
          <div className="eyebrow mb-2">{i >= initial.length ? 'Comeback · ще раз' : 'Spell it'}</div>
          <div lang="uk" className="h-title text-3xl md:text-4xl">{cue(w)}</div>
        </div>

        {/* letter tiles; a real input sits underneath so the phone keyboard opens */}
        <div className="relative">
          <div ref={tilesRef} key={i} className={`flex max-w-[92vw] flex-wrap justify-center gap-x-4 gap-y-2 ${state === 'ok' ? 'tiles-win' : ''}`}>
            {/* one group per word: “in line with” wraps as whole words, never W / ITH */}
            {wordRanges(answer).map(([from, to]) => (
            <span key={from} className="flex gap-1.5">
            {[...answer.slice(from, to)].map((ch, j) => {
              const k = from + j
              const t = typed[k] ?? ''
              const good = state === 'ok' || (t && t === ch)
              const flip = reveal ? { animationDelay: `${k * 60}ms` } : undefined
              const show = reveal ? (state === 'ok' ? ch : ch) : t
              const cls = !reveal
                ? (k < hint ? 'border-matcha bg-matcha-100 text-ink' : t ? 'border-fg bg-card' : k === val.length ? 'border-orange bg-card' : 'border-line bg-card')
                : good ? 'tile-flip border-matcha bg-matcha text-ink' : 'tile-flip border-orange-700 bg-orange text-ink'
              return (
                <span key={k} style={flip} className={`grid h-11 w-9 place-items-center rounded-xl border-2 text-xl font-black uppercase md:h-14 md:w-11 md:text-2xl ${cls} ${!reveal && t && k === val.length - 1 ? 'pop' : ''}`}>
                  {show}
                </span>
              )
            })}
            </span>
            ))}
          </div>
          <input ref={input} autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" aria-label="Type the English word"
            className="absolute inset-0 h-full w-full cursor-text opacity-0" value={val} onChange={(e) => onType(e.target.value)} />
        </div>

        <div className="min-h-12 text-center">
          {state === 'ok' && <div className="pop text-lg font-black text-accent">+{gain} {fuse > FUSE / 2 ? '· lightning fast ⚡' : ''}</div>}
          {state === 'no' && <div className="pop text-sm" lang="uk">{fuse <= 0 ? 'Шнур догорів.' : 'Майже.'} Правильно: <b className="text-lg text-accent">{target(w)}</b> — оранжеві клітинки показують, де помилка.</div>}
          {state === 'ask' && <p className="text-xs text-muted" lang="uk">Регістр не важливий; British і American spelling — обидва ок. Швидше — більше балів.</p>}
        </div>

        <div className="flex justify-center gap-3">
          {state === 'ask' && <button type="button" className="btn btn-ghost" onClick={giveHint}>💡 Hint <span className="text-xs text-muted">½</span></button>}
          <button className="btn btn-primary !px-8">{state === 'ask' ? 'Check' : 'Next →'} <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
        </div>
      </form>
    </GameShell>
  )
}

/** A burning fuse instead of a plain timer bar: the spark runs towards zero. */
function Fuse({ left, burning }: { left: number; burning: boolean }) {
  const p = left / FUSE
  const hot = burning && left <= 5
  return (
    <div className="relative mt-4 h-6">
      <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full border-t-2 border-dashed border-line" />
      <div className={`absolute left-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full ${hot ? 'bg-[#e5484d]' : 'bg-orange'}`} style={{ width: `${p * 100}%`, transition: 'width 1s linear' }} />
      {burning && left > 0 && (
        <span className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-xl ${hot ? 'spark text-2xl' : 'spark'}`} style={{ left: `${p * 100}%`, transition: 'left 1s linear' }}>✨</span>
      )}
      <span className={`absolute -top-1 right-0 text-xs font-black tabular-nums ${hot ? 'text-[#e5484d]' : 'text-muted'}`}>{burning ? `${left}s` : ''}</span>
    </div>
  )
}
