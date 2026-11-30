import { useEffect, useMemo, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target } from './gamePool'
import { GameShell, GameOver, fmtTime } from './GameShell'

const ROUNDS = 3
const PAIRS = 6

export default function MatchGame() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? shuffle(pool.slice(0, 30)).slice(0, ROUNDS * PAIRS) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  return <Match key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

function Match({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const rounds = Math.ceil(words.length / PAIRS)
  const [round, setRound] = useState(0)
  const [left, setLeft] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<string | null>(null)
  const [mistakes, setMistakes] = useState(0)
  const [t0] = useState(Date.now())
  const [now, setNow] = useState(Date.now())
  const [finished, setFinished] = useState<null | { score: number; secs: number }>(null)

  const batch = words.slice(round * PAIRS, round * PAIRS + PAIRS)
  const rightCol = useMemo(() => shuffle(batch), [round]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (finished) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [finished])

  const pick = (id: string) => {
    if (!left) return
    if (id === left) {
      const nd = new Set(done); nd.add(id); setDone(nd); setLeft(null)
      if (batch.every((w) => nd.has(w.id))) {
        if (round + 1 < rounds) setTimeout(() => { setRound(round + 1) }, 300)
        else {
          const secs = (Date.now() - t0) / 1000
          const score = Math.max(0, words.length * 10 - mistakes * 5 + Math.max(0, Math.round(120 - secs)))
          setFinished({ score, secs })
          void saveGame(sid, 'match', score, words.length * 10 + 120, secs)
        }
      }
    } else {
      setWrong(id); setMistakes((m) => m + 1)
      setTimeout(() => setWrong(null), 300)
    }
  }

  if (finished) {
    return (
      <GameShell title="Match">
        <GameOver big={finished.score} label="points" onAgain={onAgain}
          celebrate={mistakes === 0 ? 'Zero mistakes. Clean run ✓' : undefined}
          lines={<p className="text-center font-semibold">{fmtTime(finished.secs)} · {mistakes} miss{mistakes === 1 ? '' : 'es'}</p>} />
      </GameShell>
    )
  }

  const btn = 'min-h-16 w-full rounded-2xl border px-3 py-3 text-left font-bold transition-all'
  return (
    <GameShell title="Match" right={<>Round {round + 1}/{rounds} · {fmtTime((now - t0) / 1000)}</>}>
      <p className="mt-2 text-sm text-muted" lang="uk">Тапни англійське слово, потім його переклад.</p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-3">
          {batch.map((w) => (
            <button key={w.id} disabled={done.has(w.id)} onClick={() => setLeft(w.id)}
              className={`${btn} ${done.has(w.id) ? 'border-transparent bg-matcha-100 text-ink/40' : left === w.id ? 'border-orange bg-orange text-ink' : 'border-line bg-card'}`}>
              {target(w)}
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {rightCol.map((w) => (
            <button key={w.id} disabled={done.has(w.id)} onClick={() => pick(w.id)} lang="uk"
              className={`${btn} text-sm ${done.has(w.id) ? 'border-transparent bg-matcha-100 text-ink/40' : wrong === w.id ? 'shake border-orange-700' : 'border-line bg-card'}`}>
              {w.ua}
            </button>
          ))}
        </div>
      </div>
    </GameShell>
  )
}
