import { useEffect, useMemo, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target, pickWords } from './gamePool'
import { GameShell, fmtTime } from './GameShell'
import { ComboBadge, Result, ScoreCounter, forgiveEscaped, rememberEscaped, useCombo, useScore } from './kit'

const ROUNDS = 3
const PAIRS = 6

export default function MatchGame() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? pickWords(pool, ROUNDS * PAIRS) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  return <Match key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

/** Pairs on the clock. Each right pair scores 10 × combo; pairs she got wrong come back in a short Comeback round. */
function Match({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const [rounds, setRounds] = useState<Word[][]>(() => Array.from({ length: Math.ceil(words.length / PAIRS) }, (_, r) => words.slice(r * PAIRS, r * PAIRS + PAIRS)))
  const [round, setRound] = useState(0)
  const [left, setLeft] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(new Set())
  const [wrong, setWrong] = useState<string | null>(null)
  const [missed, setMissed] = useState<Word[]>([]) // words she mismatched at least once
  const [points, setPoints] = useState(0)
  const shown = useScore()
  const combo = useCombo()
  const [startedAt] = useState(() => new Date().toISOString())
  const [t0] = useState(Date.now())
  const [now, setNow] = useState(Date.now())
  const [finished, setFinished] = useState<null | { score: number; secs: number }>(null)

  const batch = rounds[round]
  const comeback = round >= ROUNDS
  const rightCol = useMemo(() => shuffle(batch), [round]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (finished) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [finished])

  const finish = (pts: number) => {
    const secs = (Date.now() - t0) / 1000
    const score = pts + Math.max(0, Math.round(120 - secs)) // speed bonus
    setFinished({ score, secs })
    const missIds = new Set(missed.map((w) => w.id))
    rememberEscaped([...missIds])
    forgiveEscaped(words.filter((w) => !missIds.has(w.id)).map((w) => w.id))
    void saveGame(sid, 'rush', score, words.length * 30 + 120, secs)
  }

  const pick = (id: string, el?: Element) => {
    if (!left) return
    const w = batch.find((x) => x.id === left)!
    if (id === left) {
      const pts = combo.hit(10)
      const total = points + pts
      setPoints(total); shown.add(pts, el ?? null, `+${pts}`, pts >= 30 ? 'bg-orange text-ink scale-125' : 'bg-orange text-ink')
      const nd = new Set(done); nd.add(id); setDone(nd); setLeft(null)
      if (batch.every((x) => nd.has(x.id))) {
        if (round + 1 < rounds.length) { setTimeout(() => { setRound(round + 1); setDone(new Set()) }, 300); return }
        // after the 3 main rounds: the pairs she missed come back once
        const back = [...new Map(missed.map((m) => [m.id, m])).values()]
        if (!comeback && back.length >= 2) { setRounds([...rounds, back.slice(0, PAIRS)]); setTimeout(() => { setRound(round + 1); setDone(new Set()) }, 400); return }
        finish(total)
      }
    } else {
      combo.miss()
      setWrong(id); if (!missed.some((m) => m.id === w.id)) setMissed([...missed, w])
      setTimeout(() => setWrong(null), 300)
    }
  }

  if (finished) {
    return (
      <GameShell title="Match Rush">
        <Result sid={sid} game="rush" startedAt={startedAt} score={finished.score} label="points" onAgain={onAgain}
          bestCombo={combo.best} escaped={missed.map((m) => ({ key: m.id, en: target(m), ua: m.ua, wordId: m.id }))}
          lines={<p className="font-semibold">{fmtTime(finished.secs)} · {missed.length ? `${missed.length} tricky pair${missed.length === 1 ? '' : 's'}` : 'zero mistakes ✓'}</p>} />
      </GameShell>
    )
  }

  const btn = 'relative min-h-16 w-full rounded-2xl border px-3 py-3 text-left font-bold transition-all'
  return (
    <GameShell title="Match Rush" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><span className="text-muted">{fmtTime((now - t0) / 1000)}</span><ScoreCounter value={shown.value} k={shown.k} /></span>}>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm">
        <p className="text-muted" lang="uk">{comeback ? 'Comeback round: пари, на яких ти помилилась.' : 'Тапни англійське слово, потім його переклад. 3 підряд — ×2, 5 підряд — ×3.'}</p>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black ${comeback ? 'bg-orange text-ink' : 'bg-grey-200 dark:bg-ink-800'}`}>{comeback ? 'Comeback' : `Round ${round + 1}/${ROUNDS}`}</span>
      </div>
      <div key={round} className="pop mt-5 grid grid-cols-2 gap-3">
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
            <button key={w.id} disabled={done.has(w.id)} onClick={(e) => pick(w.id, e.currentTarget)} lang="uk"
              className={`${btn} text-sm ${done.has(w.id) ? 'border-transparent bg-matcha-100 text-ink/40' : wrong === w.id ? 'shake border-orange-700' : 'border-line bg-card'}`}>
              {w.ua}
            </button>
          ))}
        </div>
      </div>
    </GameShell>
  )
}
