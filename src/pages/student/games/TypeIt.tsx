import { useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess, useSettings } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { checkTyped, shuffle } from '../../../lib/words'
import type { Word } from '../../../lib/types'
import { useGamePool, target, cue } from './gamePool'
import { GameShell, GameOver } from './GameShell'

const N = 10

export default function TypeIt() {
  const { profile } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const pool = useGamePool(sid, settings.attempt2, access.isOpen)
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => (pool ? shuffle(pool.slice(0, 25)).slice(0, N) : null), [pool === null, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!words) return null
  return <Typer key={seed} words={words} sid={sid} onAgain={() => setSeed((s) => s + 1)} />
}

function Typer({ words, sid, onAgain }: { words: Word[]; sid: string; onAgain: () => void }) {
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
      if (ni >= words.length) void saveGame(sid, 'type', score, words.length, (Date.now() - t0) / 1000)
      setTimeout(() => input.current?.focus(), 0)
      return
    }
    if (!val.trim()) return
    if (checkTyped(val, w.en)) { setState('ok'); setScore((s) => s + 1) }
    else { setState('no'); setMisses((m) => [...m, w]) }
  }

  if (done) {
    return (
      <GameShell title="Type it">
        <GameOver big={`${score}/${words.length}`} label="spelled right" onAgain={onAgain}
          celebrate={score === words.length ? `${score}/${score} — perfect spelling ✓` : undefined}
          lines={misses.length > 0 && (
            <div className="rounded-3xl border border-line p-4">
              <div className="eyebrow mb-2">Робота над помилками</div>
              <ul className="space-y-1 text-sm">{misses.map((m) => <li key={m.id}><b>{target(m)}</b> <span className="text-muted" lang="uk">— {m.ua}</span></li>)}</ul>
            </div>
          )} />
      </GameShell>
    )
  }

  const answer = target(w)
  return (
    <GameShell title="Type it" right={<>{i + 1}/{words.length} · {score} ✓</>}>
      <p className="mt-2 text-sm text-muted" lang="uk">Впиши англійське слово. Регістр і дрібні знаки не важливі; British і American spelling — обидва ок.</p>
      <form onSubmit={submit} className="my-auto flex flex-col gap-5 py-8">
        <div className="text-center">
          <div className="eyebrow mb-3">Translate</div>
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
