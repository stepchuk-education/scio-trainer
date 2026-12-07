import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target } from './gamePool'
import { GameShell, GameOver } from './GameShell'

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

function makeQ(words: Word[], i: number) {
  const w = words[i % words.length]
  const others = shuffle(words.filter((x) => x.id !== w.id && x.ua !== w.ua)).slice(0, 3)
  return { w, options: shuffle([w, ...others]) }
}

function Speed({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const order = useMemo(() => shuffle(words), [words])
  const [started, setStarted] = useState(false)
  const [i, setI] = useState(0)
  const [q, setQ] = useState(() => makeQ(order, 0))
  const [left, setLeft] = useState(SECONDS)
  const [correct, setCorrect] = useState(0)
  const [misses, setMisses] = useState<Word[]>([])
  const [flash, setFlash] = useState<{ id: string; ok: boolean } | null>(null)
  const saved = useRef(false)

  useEffect(() => {
    if (!started || left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [started, left])

  useEffect(() => {
    if (started && left <= 0 && !saved.current) { saved.current = true; void saveGame(sid, 'speed', correct, correct + misses.length, SECONDS) }
  }, [left, started, sid, correct, misses.length])

  const answer = useCallback((w: Word) => {
    if (flash || left <= 0) return
    const ok = w.id === q.w.id
    setFlash({ id: w.id, ok })
    if (ok) setCorrect((c) => c + 1); else setMisses((m) => [...m, q.w])
    setTimeout(() => { setFlash(null); setI(i + 1); setQ(makeQ(order, i + 1)) }, ok ? 180 : 650)
  }, [flash, left, q, i, order])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!started) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setStarted(true) } return }
      const n = '1234'.indexOf(e.key)
      const a = 'abcd'.indexOf(e.key.toLowerCase())
      const k = n >= 0 ? n : a
      if (k >= 0 && q.options[k]) answer(q.options[k])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [answer, q, started])

  if (!started) {
    return (
      <GameShell title="Speed round">
        <div className="my-auto text-center">
          <div className="h-display text-8xl">60<span className="text-orange">s</span></div>
          <p className="mt-4 text-lg font-semibold">Pick the right translation. As many as you can.</p>
          <p className="text-sm text-muted" lang="uk">Помилки не штрафуються — тут тренуємо швидкість.</p>
          <button className="btn btn-primary mt-8 !min-h-14 !px-10 text-lg" onClick={() => setStarted(true)}>Go</button>
        </div>
      </GameShell>
    )
  }

  if (left <= 0) {
    const uniq = [...new Map(misses.map((m) => [m.id, m])).values()]
    return (
      <GameShell title="Speed round">
        <GameOver big={correct} label="correct in 60 seconds" onAgain={onAgain}
          celebrate={correct >= 20 ? `${correct} in a minute — that’s fast ✓` : undefined}
          lines={uniq.length > 0 && (
            <div className="rounded-3xl border border-line p-4">
              <div className="eyebrow mb-2">Робота над помилками</div>
              <ul className="space-y-1 text-sm">{uniq.map((m) => <li key={m.id}><b>{target(m)}</b> <span className="text-muted" lang="uk">— {m.ua}</span></li>)}</ul>
            </div>
          )} />
      </GameShell>
    )
  }

  return (
    <GameShell title="Speed round" right={<span className={left <= 10 ? 'text-orange-700' : ''}>{left}s · {correct} ✓</span>}>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all duration-1000 ease-linear" style={{ width: `${(left / SECONDS) * 100}%` }} /></div>
      <div className="my-10 text-center">
        <div className="h-title text-4xl md:text-5xl">{target(q.w)}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {q.options.map((o, k) => {
          const st = flash ? (o.id === q.w.id ? 'bg-matcha border-matcha text-ink' : flash.id === o.id ? 'shake border-orange-700' : 'opacity-50 border-line') : 'border-line bg-card hover:border-fg'
          return (
            <button key={o.id} onClick={() => answer(o)} lang="uk" className={`flex min-h-16 items-center gap-3 rounded-2xl border px-4 text-left font-bold transition-colors ${st}`}>
              <span className="kbd hidden md:inline">{k + 1}</span>{o.ua}
            </button>
          )
        })}
      </div>
    </GameShell>
  )
}
