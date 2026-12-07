import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useGames, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target } from './gamePool'
import { GameShell } from './GameShell'
import { BigTimer, ComboBadge, Result, ScoreCounter, useScore, forgiveEscaped, rememberEscaped, requeue, useCombo } from './kit'

const SECONDS = 60

export default function SpeedRound() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? pool.slice(0, 60) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  return <Speed key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

function makeQ(words: Word[], i: number, all: Word[] = words) {
  const w = words[i % words.length]
  const others = shuffle(all.filter((x) => x.id !== w.id && x.ua !== w.ua)).slice(0, 3)
  return { w, options: shuffle([w, ...others]) }
}

function Speed({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  // words that got away before stay at the front; the rest is shuffled
  const [order, setOrder] = useState(() => [...words.slice(0, 8).filter((_, k) => k < 4), ...shuffle(words.slice(4))])
  const [started, setStarted] = useState(false)
  const [startedAt, setStartedAt] = useState('')
  const [i, setI] = useState(0)
  const [q, setQ] = useState(() => makeQ(order, 0))
  const [left, setLeft] = useState(SECONDS)
  const [correct, setCorrect] = useState(0)
  const [points, setPoints] = useState(0)
  const shown = useScore()
  const [misses, setMisses] = useState<Word[]>([])
  const [hits, setHits] = useState<string[]>([])
  const [flash, setFlash] = useState<{ id: string; ok: boolean } | null>(null)
  const combo = useCombo()
  const games = useGames(sid)
  const pb = Math.max(0, ...games.filter((g) => g.game === 'panic' && (!startedAt || g.created_at < startedAt)).map((g) => g.score))
  const saved = useRef(false)
  const start = () => { setStartedAt(new Date().toISOString()); setStarted(true) }

  useEffect(() => {
    if (!started || left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [started, left])

  useEffect(() => {
    if (started && left <= 0 && !saved.current) {
      saved.current = true
      const missIds = misses.map((m) => m.id)
      rememberEscaped(missIds); forgiveEscaped(hits.filter((h) => !missIds.includes(h)))
      void saveGame(sid, 'panic', points, Math.max(points, (correct + misses.length) * 30), SECONDS)
    }
  }, [left, started, sid, correct, points, misses, hits])

  const answer = useCallback((w: Word) => {
    if (flash || left <= 0) return
    const ok = w.id === q.w.id
    setFlash({ id: w.id, ok })
    let next = order
    if (ok) {
      const pts = combo.hit(10)
      setCorrect((c) => c + 1); setPoints((p) => p + pts); shown.add(pts, document.querySelector(`[data-opt="${w.id}"]`), pts >= 20 ? `🔥 +${pts}` : `+${pts}`, pts >= 30 ? 'bg-ink text-orange' : 'bg-orange text-ink'); setHits((h) => [...h, w.id])
    } else {
      combo.miss(); setMisses((m) => [...m, q.w])
      // the missed word comes back a few questions later
      if (!misses.some((m) => m.id === q.w.id)) { next = requeue(order, i, q.w, 4); setOrder(next) }
    }
    setTimeout(() => { setFlash(null); setI(i + 1); setQ(makeQ(next, i + 1, words)) }, ok ? 180 : 650)
  }, [flash, left, q, i, order, combo, shown, misses, words])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!started) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start() } return }
      if (left <= 0) return
      const n = '1234'.indexOf(e.key)
      const a = 'abcd'.indexOf(e.key.toLowerCase())
      const k = n >= 0 ? n : a
      if (k >= 0 && q.options[k]) answer(q.options[k])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [answer, q, started, left]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!started) {
    return (
      <GameShell title="60-Second Panic">
        <div className="my-auto text-center">
          <div className="h-display text-8xl">60<span className="text-orange">s</span></div>
          <p className="mt-4 text-lg font-semibold">Pick the right translation. As many as you can.</p>
          <p className="text-sm text-muted" lang="uk">3 підряд — ×2, 5 підряд — ×3. Помилка скидає серію, а слово повернеться через кілька питань.</p>
          {pb > 0 && <p className="hand mt-3 text-2xl text-accent">to beat: {pb}</p>}
          <button className="btn btn-primary mt-8 !min-h-14 !px-10 text-lg" onClick={start}>Go</button>
        </div>
      </GameShell>
    )
  }

  if (left <= 0) {
    return (
      <GameShell title="60-Second Panic">
        <Result sid={sid} game="speed" startedAt={startedAt} score={points} label="points in 60 seconds" onAgain={onAgain}
          bestCombo={combo.best} escaped={misses.map((m) => ({ key: m.id, en: target(m), ua: m.ua, wordId: m.id }))}
          lines={<p className="font-semibold">{correct} correct · {misses.length} missed</p>} />
      </GameShell>
    )
  }

  return (
    <GameShell title="60-Second Panic" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><ScoreCounter value={shown.value} k={shown.k} /></span>}>
      {left <= 10 && <div key={left} className="panic-vignette pointer-events-none fixed inset-0 z-40" />}
      <div className="mt-3 flex items-center justify-between">
        <BigTimer left={left} total={SECONDS} />
        <div className="text-right text-xs font-bold text-muted">
          {pb > 0 && (points > pb ? <span key="nb" className="bump rounded-full bg-orange px-2 py-0.5 text-sm text-ink">new best!</span> : <span>best {pb}<br /><span className="text-fg">{Math.max(0, pb - points + 1)} to beat it</span></span>)}
        </div>
      </div>
      <div className="my-6 text-center">
        <div key={i} className="pop h-title text-4xl md:text-5xl">{target(q.w)}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {q.options.map((o, k) => {
          const st = flash ? (o.id === q.w.id ? 'bg-matcha border-matcha text-ink' : flash.id === o.id ? 'shake border-orange-700' : 'opacity-50 border-line') : 'border-line bg-card hover:border-fg'
          return (
            <button key={o.id} data-opt={o.id} onClick={() => answer(o)} lang="uk" className={`relative flex min-h-16 items-center gap-3 rounded-2xl border px-4 text-left font-bold transition-colors ${st}`}>
              <span className="kbd hidden md:inline">{k + 1}</span>{o.ua}
            </button>
          )
        })}
      </div>
    </GameShell>
  )
}
