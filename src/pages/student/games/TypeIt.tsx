import { useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { checkTyped } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target, cue, pickWords } from './gamePool'
import { GameShell } from './GameShell'
import { ComboBadge, Result, forgiveEscaped, rememberEscaped, useCombo } from './kit'

const N = 10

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

/** Misspelled words come back once at the end; 10 points × combo per word, a hint halves it. */
function Typer({ words: initial, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
  const [words, setWords] = useState(initial)
  const [startedAt] = useState(() => new Date().toISOString())
  const [points, setPoints] = useState(0)
  const combo = useCombo()
  const [i, setI] = useState(0)
  const [val, setVal] = useState('')
  const [state, setState] = useState<'ask' | 'ok' | 'no'>('ask')
  const [hint, setHint] = useState(0)
  const [score, setScore] = useState(0)
  const [misses, setMisses] = useState<Word[]>([])
  const [t0] = useState(Date.now())
  const input = useRef<HTMLInputElement>(null)
  const done = i >= words.length
  const w = words[i]

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (state !== 'ask') {
      const ni = i + 1
      setI(ni); setVal(''); setState('ask'); setHint(0)
      if (ni >= words.length) {
        const missIds = misses.map((m) => m.id)
        rememberEscaped(missIds); forgiveEscaped(initial.filter((x) => !missIds.includes(x.id)).map((x) => x.id))
        void saveGame(sid, 'spell', points, initial.length * 30, (Date.now() - t0) / 1000)
      }
      setTimeout(() => input.current?.focus(), 0)
      return
    }
    if (!val.trim()) return
    if (checkTyped(val, w.en)) { setState('ok'); setScore((s) => s + 1); setPoints((p) => p + combo.hit(hint ? 5 : 10)) }
    else {
      setState('no'); combo.miss()
      // first miss on this word: it comes back once at the end
      if (!misses.some((m) => m.id === w.id)) { setMisses((m) => [...m, w]); setWords((ws) => [...ws, w]) }
    }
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

  const answer = target(w)
  return (
    <GameShell title="Spell Check" right={<span className="flex items-center gap-2"><ComboBadge streak={combo.streak} />{i + 1}/{words.length} · {points}</span>}>
      <p className="mt-2 text-sm text-muted" lang="uk">Впиши англійське слово. Регістр і дрібні знаки не важливі; British і American spelling — обидва ок.</p>
      <form onSubmit={submit} className="my-auto flex flex-col gap-5 py-8">
        <div className="text-center">
          <div className="eyebrow mb-3">{i >= initial.length ? 'Comeback · ще раз' : 'Translate'}</div>
          <div lang="uk" className="h-title text-3xl md:text-4xl">{cue(w)}</div>
          {hint > 0 && state === 'ask' && <div className="mt-3 font-mono text-lg tracking-widest text-muted">{answer.slice(0, hint)}{'·'.repeat(Math.max(0, answer.length - hint))}</div>}
        </div>
        <input ref={input} autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off"
          className={`field text-center text-2xl ${state === 'ok' ? '!border-matcha bg-matcha-100' : state === 'no' ? 'shake !border-orange-700' : ''}`}
          value={val} onChange={(e) => state === 'ask' && setVal(e.target.value)} placeholder="type in English" />
        {state === 'ok' && <div className="pop text-center text-lg font-bold">✓ {answer}</div>}
        {state === 'no' && (
          <div className="pop text-center">
            <div className="text-sm text-muted" lang="uk">Правильно:</div>
            <div className="text-2xl font-bold text-accent">{answer}</div>
          </div>
        )}
        <div className="flex justify-center gap-3">
          {state === 'ask' && <button type="button" className="btn btn-ghost" onClick={() => setHint((h) => Math.min(answer.length - 1, h + 1))}>Hint</button>}
          <button className="btn btn-primary !px-8">{state === 'ask' ? 'Check' : 'Next →'} <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
        </div>
      </form>
    </GameShell>
  )
}
