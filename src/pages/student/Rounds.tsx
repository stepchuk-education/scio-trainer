import { wordTag } from '../../lib/wordTags'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { reviewWord } from '../../lib/repo'
import { canSpeak, playWord } from '../../lib/speech'
import type { Word, WordProgress } from '../../lib/types'
import { CardsInfo, FlipCard, IconBtn } from './Study'
import { Ua } from '../../ui/kit'

/* New words are learned in three short rounds, not one pass:
     1 · Meet      — the card, the voice, say it aloud (“Know it” if she already knew it)
     2 · Recall    — English → Ukrainian
     3 · Reverse   — Ukrainian → English (the way the test needs it)
   A word is “Got it” after 2 right answers of 3; the ones still shaky come back (“Once more”) until they are,
   at most twice more. Nothing is saved until a word is decided, so the rounds can be left without harm. */

type Round = 1 | 2 | 3 | 4
interface Step { word: Word; round: Round }
export interface RoundsTally { learned: number; know: number; not_yet: number }

const ROUND: Record<Round, { en: string; ua: string; mode: 'en_ua' | 'ua_en' }> = {
  1: { en: 'Round 1 · Meet the words', ua: 'Переверни картку, послухай і повтори слово вголос.', mode: 'en_ua' },
  2: { en: 'Round 2 · Recall the translation', ua: 'Англійське слово → згадай переклад, потім переверни.', mode: 'en_ua' },
  3: { en: 'Round 3 · The other way round', ua: 'Український переклад → згадай англійське слово. Саме так воно знадобиться в тесті.', mode: 'ua_en' },
  4: { en: 'Once more', ua: 'Слова, які ще не трималися двічі. Ще одна спроба.', mode: 'ua_en' },
}

export default function Rounds({ sid, words, progress, sound, toggleSound, onDone, label }: {
  sid: string; words: Word[]; progress: Map<string, WordProgress>; sound: boolean; toggleSound: () => void; onDone: (t: RoundsTally) => void
  /** heading above the round title, e.g. “Finish pack 1” */
  label?: string
}) {
  const nav = useNavigate()
  const [queue, setQueue] = useState<Step[]>(() => words.map((w) => ({ word: w, round: 1 as Round })))
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [intro, setIntro] = useState<Round | null>(1)
  const [right, setRight] = useState<Record<string, number>>({})
  const [extra, setExtra] = useState<Record<string, number>>({})
  const [known, setKnown] = useState<Set<string>>(new Set())
  const [history, setHistory] = useState<Array<{ i: number; right: Record<string, number>; extra: Record<string, number>; queue: Step[] }>>([])
  const [info, setInfo] = useState(false)
  const [saving, setSaving] = useState(false)
  const step = queue[i]
  // rough total for the progress bar: 3 rounds of every word
  const total = useMemo(() => Math.max(queue.length, words.length * 3), [queue.length, words.length])

  const finish = async (r: Record<string, number>, k: Set<string>) => {
    setSaving(true)
    const t: RoundsTally = { learned: 0, know: k.size, not_yet: 0 }
    for (const w of words) {
      if (k.has(w.id)) continue
      const ok = (r[w.id] ?? 0) >= 2
      await reviewWord(sid, w.id, ok ? 'learned' : 'not_yet', 'en_ua', progress.get(w.id))
      if (ok) t.learned++; else t.not_yet++
    }
    onDone(t)
  }

  /** Move on; when a round ends, build the next one. */
  const advance = (r: Record<string, number>, ex: Record<string, number>, k: Set<string>, q: Step[]) => {
    setFlipped(false)
    const ni = i + 1
    if (ni < q.length) { setI(ni); if (q[ni].round !== q[i].round) setIntro(q[ni].round); return }
    const cur = q[i].round
    const live = words.filter((w) => !k.has(w.id))
    let next: Step[] = []
    if (cur === 1) next = live.map((w) => ({ word: w, round: 2 as Round }))
    else if (cur === 2) next = live.map((w) => ({ word: w, round: 3 as Round }))
    else next = live.filter((w) => (r[w.id] ?? 0) < 2 && (ex[w.id] ?? 0) < 2).map((w) => ({ word: w, round: 4 as Round }))
    if (!next.length) { void finish(r, k); return }
    setQueue([...q, ...next]); setI(ni); setIntro(next[0].round !== cur ? next[0].round : null)
  }

  const answer = (ok: boolean) => {
    if (!step || saving) return
    setHistory((h) => [...h.slice(-30), { i, right, extra, queue }])
    const r = ok ? { ...right, [step.word.id]: (right[step.word.id] ?? 0) + 1 } : right
    const ex = step.round === 4 ? { ...extra, [step.word.id]: (extra[step.word.id] ?? 0) + 1 } : extra
    setRight(r); setExtra(ex)
    advance(r, ex, known, queue)
  }
  const meetNext = () => { setHistory((h) => [...h.slice(-30), { i, right, extra, queue }]); advance(right, extra, known, queue) }
  const knowIt = async () => {
    if (!step || saving) return
    await reviewWord(sid, step.word.id, 'know', 'en_ua', progress.get(step.word.id))
    const k = new Set(known).add(step.word.id)
    setKnown(k)
    advance(right, extra, k, queue)
  }
  const undo = () => {
    const last = history[history.length - 1]
    if (!last) return
    setHistory(history.slice(0, -1)); setI(last.i); setRight(last.right); setExtra(last.extra); setQueue(last.queue); setFlipped(false); setIntro(null)
  }

  // keyboard: Space flips, 1/2 answer, Enter goes on in round 1
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (intro) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setIntro(null) } return }
      if (e.key === ' ') { e.preventDefault(); setFlipped((f) => !f); return }
      if (!step) return
      if (step.round === 1) { if (e.key === 'Enter' || e.key === 'ArrowRight') meetNext(); return }
      if (e.key === '1' || e.key === 'ArrowLeft') answer(false)
      if (e.key === '2' || e.key === 'ArrowRight') answer(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (!step) return null
  const R = ROUND[step.round]
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-2">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800">
          <div className="h-full bg-orange transition-all" style={{ width: `${Math.min(100, (i / total) * 100)}%` }} />
        </div>
        <span className="text-sm font-bold tabular-nums">{Math.min(step.round, 3)}/3</span>
        <IconBtn label="Back one card" disabled={!history.length} onClick={undo}>↶</IconBtn>
        {canSpeak() && <IconBtn label={sound ? 'Sound on — tap to mute' : 'Muted — tap for sound'} onClick={toggleSound}>{sound ? '🔊' : '🔇'}</IconBtn>}
        <IconBtn label="How cards work" onClick={() => setInfo(true)}>i</IconBtn>
      </div>

      {intro ? (
        <div className="pop my-auto py-10 text-center">
          <div className="eyebrow">{label ?? 'New words'} · {words.length - known.size}</div>
          {/* what today's new words are: e.g. 3 · Test language and 2 · GAP · Maths */}
          {intro === 1 && <div className="mt-3 flex flex-wrap justify-center gap-1.5">{groupsOf(words.filter((w) => !known.has(w.id))).map(([k, n]) => <span key={k} className={`rounded-full px-3 py-1 text-xs font-black ${k.startsWith('GAP') ? 'bg-fg text-bg' : 'border border-line'}`}>{n} · {k}</span>)}</div>}
          <div className="h-display mt-3 text-4xl md:text-5xl">{ROUND[intro].en}<span className="text-orange">.</span></div>
          <p className="mx-auto mt-3 max-w-sm text-muted" lang="uk">{ROUND[intro].ua}</p>
          {intro === 1 && label && <p className="mx-auto mt-2 max-w-sm text-sm font-semibold" lang="uk">Слова, з якими ще невпевнено. Пройдемо їх у три кола — і вони зарахуються.</p>}
          {intro === 1 && <p className="mx-auto mt-2 max-w-sm text-xs text-muted" lang="uk">Три короткі кола: знайомство, згадати переклад, і навпаки. Слово вважається вивченим після двох правильних відповідей.</p>}
          <button className="btn btn-primary mt-8 !min-h-14 !px-10" onClick={() => setIntro(null)} autoFocus>{intro === 1 ? 'Start' : 'Go'}</button>
        </div>
      ) : (<>
        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="eyebrow">{R.en}</span>
          {step.round === 4 && <span className="rounded-full bg-orange px-2 py-0.5 text-[11px] font-black text-ink">once more</span>}
        </div>
        <FlipCard key={`${i}-${step.word.id}`} word={step.word} mode={R.mode} flipped={flipped} sound={sound} isReview={step.round !== 1}
          onFlip={() => setFlipped((f) => !f)}
          onSwipe={(d) => { if (step.round === 1) { if (d === 'up') void knowIt(); else meetNext() } else answer(d === 'right') }} />
        <div className="safe-bottom mt-auto pb-2">
          {step.round === 1 ? (<>
            <div className="mb-3 flex justify-center">
              <button onClick={() => playWord(step.word)} className="rounded-full border border-line px-4 py-2 text-sm font-bold hover:border-fg">🔁 Say it after the voice</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn btn-dark !min-h-14" onClick={() => void knowIt()}>I knew it</button>
              <button className="btn btn-primary !min-h-14" onClick={meetNext}>Next → <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
            </div>
          </>) : (
            <div className="grid grid-cols-2 gap-3">
              <button className="btn btn-primary !min-h-14" onClick={() => answer(false)} disabled={saving}>Not yet <span className="kbd hidden border-ink/30 text-ink md:inline">1</span></button>
              <button className="btn btn-matcha !min-h-14" onClick={() => answer(true)} disabled={saving}>Got it ✓ <span className="kbd hidden border-ink/30 text-ink md:inline">2</span></button>
            </div>
          )}
          {step.round !== 1 && !flipped && <p className="mt-2 text-center text-xs text-muted"><Ua>Спершу згадай сама, потім переверни картку.</Ua></p>}
        </div>
      </>)}
      {info && <CardsInfo review={false} onClose={() => setInfo(false)} />}
    </div>
  )
}

/** Today's new words by kind (lib/wordTags): “Test language”, “GAP · Maths”, “Power verbs”… */
function groupsOf(ws: Word[]): Array<[string, number]> {
  const m = new Map<string, number>()
  for (const w of ws) { const t = wordTag(w); const k = t.test === 'GAP' ? `GAP · ${t.topic ?? ''}` : t.topic ?? 'My words'; m.set(k, (m.get(k) ?? 0) + 1) }
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
