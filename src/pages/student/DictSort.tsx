import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { reviewWord } from '../../lib/repo'
import { dictById, meaningOptions, TOPIC_UA } from '../../lib/dictionary'
import { BASE_WORDS } from '../../lib/words'
import { canSpeak, playWord } from '../../lib/speech'
import type { Word } from '../../lib/types'
import { LevelChip } from '../../ui/LevelChip'

const POS_FULL: Record<string, string> = { n: 'noun', v: 'verb', adj: 'adjective', adv: 'adverb', phr: 'phrase', conj: 'linker', prep: 'preposition' }

/** Four meanings for a word: base words get three of the same part of speech; pack words three other pack meanings. */
function optionsFor(w: Word): { options: string[]; answer: number } {
  const d = dictById.get(w.id)
  if (d) return meaningOptions(d)
  const pool = [...new Set(BASE_WORDS.map((x) => x.ua))].filter((u) => u !== w.ua)
  const picked: string[] = []
  while (picked.length < 3 && pool.length) picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
  const answer = Math.floor(Math.random() * (picked.length + 1))
  picked.splice(answer, 0, w.ua)
  return { options: picked, answer }
}

/* Before the three rounds: sort the dictionary words she already knows from the new ones.
   “Знаю” is checked at once (pick the meaning out of four), so the goal counts words she really did not know.
   A word she knows goes out (status “known”); a missed check or “Не знаю” becomes a new word for the rounds. */
export default function DictSort({ sid, candidates, goal, onDone }: {
  sid: string; candidates: Word[]; goal: number; onDone: (fresh: Word[], known: number) => void
}) {
  const nav = useNavigate()
  const [i, setI] = useState(0)
  const [fresh, setFresh] = useState<Word[]>([])
  const [known, setKnown] = useState(0)
  const [phase, setPhase] = useState<'ask' | 'check' | 'right' | 'wrong'>('ask')
  const [picked, setPicked] = useState<number | null>(null)
  const d = candidates[i]
  const meta = d ? dictById.get(d.id) : undefined
  const check = useMemo(() => (d ? optionsFor(d) : null), [d])

  const next = (f: Word[], k: number) => {
    if (f.length >= goal || i + 1 >= candidates.length) { onDone(f, k); return }
    setI(i + 1); setPhase('ask'); setPicked(null)
  }
  if (!d) return null

  const dontKnow = () => { const f = [...fresh, d]; setFresh(f); next(f, known) }
  const pick = async (k: number) => {
    if (phase !== 'check' || !check) return
    setPicked(k)
    if (k === check.answer) { await reviewWord(sid, d.id, 'know', 'en_ua', undefined); setKnown(known + 1); setPhase('right') }
    else { setPhase('wrong') }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col" lang="uk">
      <div className="top-bar flex items-center gap-2">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="flex flex-1 gap-1">
          {Array.from({ length: goal }, (_, k) => <div key={k} className={`h-2 flex-1 rounded-full ${k < fresh.length ? 'bg-orange' : 'bg-grey-200 dark:bg-ink-800'}`} />)}
        </div>
        <span className="text-sm font-bold tabular-nums">{fresh.length}/{goal}</span>
      </div>
      <p className="mt-3 text-xs text-muted">Нові слова на сьогодні: {fresh.length} з {goal}{known ? ` · вже знаєш: ${known} — йдемо далі` : ''}</p>

      <div className="pop my-5 flex flex-1 flex-col items-center justify-center rounded-[2rem] border border-line bg-card p-6 text-center" key={d.id}>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <LevelChip level={d.level} />
          {meta && <span className="rounded-full border border-line px-2.5 py-0.5 text-[11px] font-bold text-muted">{TOPIC_UA[meta.topic]}</span>}
        </div>
        <button onClick={() => canSpeak() && playWord(d)} lang="en" className={`h-title mt-5 break-words ${d.en.length > 18 ? 'text-3xl' : 'text-5xl'}`}>{d.en}</button>
        {meta && <div className="mt-1 text-sm font-semibold text-muted">{meta.pos.split('/').map((x) => POS_FULL[x] ?? x).join(' / ')}</div>}
        {d.example && <p lang="en" className="mt-4 max-w-sm text-base italic text-muted">“{d.example}”</p>}

        {phase !== 'ask' && check && (
          <div className="mt-6 grid w-full gap-2">
            {phase === 'check' && <p className="text-sm font-bold">Що це означає?</p>}
            {check.options.map((o, k) => {
              const tone = phase === 'check' ? 'border-line hover:border-fg'
                : k === check.answer ? 'border-matcha bg-matcha text-ink' : k === picked ? 'border-orange bg-orange/20' : 'border-line opacity-50'
              return <button key={k} disabled={phase !== 'check'} onClick={() => void pick(k)} className={`rounded-2xl border-2 px-4 py-2.5 text-left font-semibold transition ${tone}`}>{o}</button>
            })}
          </div>
        )}
        {phase === 'right' && <p className="mt-4 font-bold">✓ Знаєш — це слово не рахуємо в нові.</p>}
        {phase === 'wrong' && <p className="mt-4 font-bold">Не зовсім — тоді вивчимо його зараз.</p>}
      </div>

      <div className="safe-bottom mt-auto pb-2">
        {phase === 'ask' && (
          <div className="grid grid-cols-2 gap-3">
            <button className="btn btn-dark !min-h-14" onClick={() => setPhase('check')}>Знаю</button>
            <button className="btn btn-primary !min-h-14" onClick={dontKnow}>Не знаю</button>
          </div>
        )}
        {(phase === 'right' || phase === 'wrong') && (
          <button className="btn btn-dark !min-h-14 w-full" onClick={() => {
            if (phase === 'wrong') { const f = [...fresh, d]; setFresh(f); next(f, known) } else next(fresh, known)
          }}>Далі →</button>
        )}
      </div>
    </div>
  )
}
