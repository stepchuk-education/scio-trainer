import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useAllWords, useAttempts, usePacks, useProgressMap } from '../../lib/hooks'
import { workoutWords } from '../../lib/wordPlan'
import { reviewWord, saveAttempt } from '../../lib/repo'
import { WW_PROGRESS } from '../../lib/weekScore'
import { checkTyped, shuffle, wordRanges } from '../../lib/words'
import { playWord } from '../../lib/speech'
import type { Word } from '../../lib/types'
import { family, POS_UA, type WPos } from '../../content/workout'
import { WORKOUT_ALL as WORKOUT } from '../../lib/workoutAll'
import { affixNote, PREFIX_POOL, SUFFIX_POOL } from '../../content/affixNotes'
import { target } from './games/gamePool'
import { FlipCard } from './Study'
import { sfx, buzz } from './games/kit'

/* Word workout — five different, hands-on steps (not another multiple-choice test):
     1 Sort     — drag each word into its part-of-speech column
     2 Memory   — find the pairs: English word ↔ Ukrainian meaning (cards close again)
     3 Gap      — drag the right word into the gap of a test sentence
     4 Puzzle   — snap the suffix (or prefix) piece onto the root; a one-line note says what it means
     5 Letters  — build the word from letter tiles (or type it)
   A word counts as learned when more than half of its steps were right on the first try.
   Progress is saved after every step: she can leave any time and continue later. Words are saved as soon as all
   their steps are done, so leaving halfway still counts what is finished.
   /workout?pack=1&scope=weak|all[&cards=1] */

type Step =
  | { t: 'sort'; ids: string[] }
  | { t: 'memory'; ids: string[] }
  | { t: 'gap'; id: string; options: string[] }
  | { t: 'puzzle'; id: string; root: string; result: string; ask: string; piece: string; pieces: string[] }
  | { t: 'letters'; id: string }
type Score = Record<string, { ok: number; n: number }>
interface Saved { ids: string[]; steps: Step[]; i: number; score: Score; done: string[] }

const STEP_UA: Record<Step['t'], [string, string]> = {
  sort: ['Sort', 'Розклади слова за частинами мови'],
  memory: ['Memory', 'Знайди пари: слово — переклад'],
  gap: ['Gap', 'Перетягни слово в пропуск'],
  puzzle: ['Puzzle', 'Приклей правильну частинку'],
  letters: ['Letters', 'Склади слово з літер'],
}
const POS_EN: Record<string, string> = { noun: 'Noun', verb: 'Verb', adjective: 'Adjective', adverb: 'Adverb', linker: 'Linker', phrase: 'Phrase', 'phrasal verb': 'Phrasal verb' }
const chunk = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, k) => xs.slice(k * n, k * n + n))

/** The suffix/prefix that turns root into result (null if the change is too irregular for a puzzle). */
function splitAffix(root: string, result: string): { piece: string; prefix: boolean } | null {
  const r = root.toLowerCase(), f = result.toLowerCase()
  const at = f.indexOf(r.replace(/e$/, ''))
  if (at > 0 && at <= 4) return { piece: `${f.slice(0, at)}-`, prefix: true }
  let k = 0
  while (k < r.length && k < f.length && r[k] === f[k]) k++
  if (k >= Math.min(4, r.length - 1) && f.length > k && f.length - k <= 6) return { piece: `-${f.slice(k)}`, prefix: false }
  return null
}

function buildSteps(words: Word[], pool: Word[]): Step[] {
  const withEntry = words.filter((w) => WORKOUT[w.id])
  const steps: Step[] = []
  chunk(shuffle(withEntry), 4).forEach((ids) => steps.push({ t: 'sort', ids: ids.map((w) => w.id) }))
  chunk(shuffle(words), 4).forEach((ids) => steps.push({ t: 'memory', ids: ids.map((w) => w.id) }))
  for (const w of shuffle(withEntry)) {
    const e = WORKOUT[w.id], t = target(w)
    const others = shuffle(pool.filter((x) => x.id !== w.id))
    const same = others.filter((x) => WORKOUT[x.id]?.pos === e.pos)
    const opts = [...same, ...others].map(target).filter((x, k, a) => x !== t && a.indexOf(x) === k).slice(0, 3)
    steps.push({ t: 'gap', id: w.id, options: shuffle([t, ...opts]) })
  }
  for (const w of shuffle(withEntry)) {
    const fam = family(WORKOUT[w.id]); const t = target(w)
    if (fam.length < 2) continue
    const root = [...fam].sort((a, b) => a[0].length - b[0].length)[0]
    const counts = fam.reduce((m, [, p]) => m.set(p, (m.get(p) ?? 0) + 1), new Map<string, number>())
    const ask = t.toLowerCase() !== root[0].toLowerCase() ? fam.find(([f]) => f.toLowerCase() === t.toLowerCase()) ?? null : fam.find(([f, p]) => f !== root[0] && counts.get(p) === 1) ?? null
    if (!ask) continue
    const sp = splitAffix(root[0], ask[0])
    if (!sp) continue
    const pool2 = sp.prefix ? PREFIX_POOL : SUFFIX_POOL
    const wrong = shuffle(pool2.filter((x) => x !== sp.piece && !sp.piece.endsWith(x.replace('-', '')))).slice(0, 3)
    steps.push({ t: 'puzzle', id: w.id, root: root[0], result: ask[0], ask: ask[1], piece: sp.piece, pieces: shuffle([sp.piece, ...wrong]) })
  }
  for (const w of shuffle(words)) steps.push({ t: 'letters', id: w.id })
  return steps
}

const stepIds = (s: Step) => ('ids' in s ? s.ids : [s.id])

type Scope = 'weak' | 'all' | 'left'

/** A new search (another pack or scope) starts a fresh workout. */
export default function WorkoutRoute() {
  const loc = useLocation()
  return <Workout key={loc.search} />
}

function Workout() {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const [params] = useSearchParams()
  const pack = Number(params.get('pack') ?? 1)
  const scope = (params.get('scope') ?? 'weak') as Scope
  const withCards = params.get('cards') === '1'
  const all = useAllWords(sid)
  const map = useProgressMap(sid)
  const PACKS = usePacks(sid)
  const info = PACKS.find((p) => p.pack === pack)
  // v2 packs are pools: the workout trains the words she met, not the whole reserve
  // the teacher's preview (nothing is saved): her own account has no progress, so the pack's first words stand in
  const preview = profile!.role === 'teacher'
  const packWords = useMemo(() => { const ws = info?.goal ? workoutWords(info, map) : all.filter((w) => w.pack === pack); return preview && !ws.length && info ? info.words.slice(0, 10) : ws }, [all, pack, info, map, preview])
  const weak = packWords.filter((w) => ['not_yet', 'new'].includes(map.get(w.id)?.status ?? 'new'))
  // “left”: the words of the week's workout she has not passed yet (to finish the last one or two)
  const attemptsRaw = useAttempts(sid)
  const attempts = attemptsRaw ?? []
  const passedIds = new Set(attempts.filter((a) => a.item_id.startsWith('ww:') && a.correct).map((a) => a.item_id.slice(3)))
  const left = packWords.filter((w) => !passedIds.has(w.id))
  const key = `scio.workout.${sid}.${pack}.${scope}`
  const saved: Saved | null = useMemo(() => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }, [key])
  const [words, setWords] = useState<Word[] | null>(null)
  useEffect(() => {
    if (words || !packWords.length || attemptsRaw === undefined) return // wait for her answers: “left” depends on them
    if (saved) setWords(saved.ids.map((id) => packWords.find((w) => w.id === id)).filter((w): w is Word => !!w))
    else setWords(scope === 'weak' && weak.length ? weak : scope === 'left' && left.length ? left : packWords)
  }, [packWords.length, attemptsRaw === undefined]) // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<'intro' | 'cards' | 'run'>(withCards ? 'cards' : 'intro')
  const [resume, setResume] = useState<Saved | null>(null)
  if (info && attemptsRaw !== undefined && !packWords.length) {
    return <div className="mx-auto max-w-xl py-16 text-center" lang="uk"><p className="font-semibold">Тут з’являться слова тижня, щойно ти почнеш їх вчити.</p><button className="btn btn-dark mt-4" onClick={() => nav(-1)}>Назад</button></div>
  }
  if (!words || !info) return null
  const notYet = weak.filter((w) => map.get(w.id)?.status === 'not_yet').length
  const fresh = weak.length - notYet

  if (phase === 'cards') return <Preview words={words} onDone={() => setPhase('run')} />
  if (phase === 'run') return <Run sid={sid} words={words} pool={packWords} storeKey={key} resume={resume} scope={scope} pack={pack} />

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">Word workout</div>
      </div>
      <div className="my-auto py-8">
        <div className="eyebrow">Week {info.week} · pack {pack} · {info.title}</div>
        <h1 className="h-display mt-2 text-4xl md:text-5xl">{scope === 'weak' ? 'Finish the week' : scope === 'left' ? 'The last words' : 'All words of the week'}<span className="text-orange">.</span></h1>
        {scope === 'weak' ? (
          <p className="mt-3 text-lg font-semibold" lang="uk">
            Не зроблено: {notYet > 0 && <>{notYet} {notYet === 1 ? 'слово позначене' : 'слів позначені'} «Not yet»</>}{notYet > 0 && fresh > 0 && ' і '}{fresh > 0 && <>{fresh} ще не відкрит{fresh === 1 ? 'е' : 'і'}</>}.
          </p>
        ) : scope === 'left' ? <p className="mt-3 text-lg font-semibold" lang="uk">Ще не засвоєно у воркауті: {words.length} {words.length === 1 ? 'слово' : 'слів'}. Пройди лише їх — і тиждень закрито.</p>
          : <p className="mt-3 text-lg font-semibold" lang="uk">Усі {words.length} слів тижня.</p>}
        <details className="mt-4 rounded-2xl border border-line bg-card">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold">Показати слова ({words.length}) ▾</summary>
          <ul className="flex flex-wrap gap-1.5 px-4 pb-4">
            {words.map((w) => <li key={w.id} className="rounded-full border border-line px-2.5 py-1 text-xs"><b>{target(w)}</b> <span className="text-muted" lang="uk">— {w.ua}</span></li>)}
          </ul>
        </details>
        <div className="mt-4 flex flex-wrap gap-1.5 text-xs font-bold" lang="uk">
          {(['sort', 'memory', 'gap', 'puzzle', 'letters'] as const).map((t, k) => <span key={t} className="rounded-full bg-grey-200 px-2.5 py-1 dark:bg-ink-800">{k + 1} · {STEP_UA[t][0]}</span>)}
        </div>
        <p className="mt-3 rounded-2xl bg-matcha-100 p-3 text-sm font-semibold text-ink" lang="uk">⏸ Можна вийти будь-коли — прогрес зберігається, і наступного разу продовжиш з того ж місця.</p>
        <div className="mt-6 flex flex-col gap-3">
          {saved && saved.i > 0 && saved.i < saved.steps.length ? (<>
            <button className="btn btn-primary !min-h-14 text-lg" onClick={() => { setResume(saved); setPhase('run') }} autoFocus>▶ Continue · {saved.i}/{saved.steps.length}</button>
            <button className="btn btn-ghost" onClick={() => { localStorage.removeItem(key); setResume(null); setPhase('run') }}>Start over</button>
          </>) : (<>
            <button className="btn btn-primary !min-h-14 text-lg" onClick={() => setPhase('run')} autoFocus>💪 Start workout</button>
            <button className="btn btn-ghost" onClick={() => setPhase('cards')}>Look through the cards first</button>
          </>)}
        </div>
      </div>
    </div>
  )
}

/** Cards first (no grading): flip, listen, next. The workout opens by itself afterwards. */
function Preview({ words, onDone }: { words: Word[]; onDone: () => void }) {
  const nav = useNavigate()
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const w = words[i]
  const next = () => { setFlipped(false); if (i + 1 >= words.length) onDone(); else setI(i + 1) }
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / words.length) * 100}%` }} /></div>
        <span className="text-sm font-bold tabular-nums">{i + 1}/{words.length}</span>
      </div>
      <div className="mt-4"><span className="eyebrow">Cards · then the workout</span></div>
      <FlipCard key={w.id} word={w} mode="en_ua" flipped={flipped} sound onFlip={() => setFlipped(!flipped)} isReview onSwipe={() => next()} />
      <div className="safe-bottom mt-auto grid grid-cols-2 gap-3 pb-2">
        <button className="btn btn-ghost !min-h-14" onClick={onDone}>Skip to workout</button>
        <button className="btn btn-primary !min-h-14" onClick={next}>{i + 1 >= words.length ? 'Workout →' : 'Next →'}</button>
      </div>
    </div>
  )
}

function Run({ sid, words, pool, storeKey, resume, scope, pack }: { sid: string; words: Word[]; pool: Word[]; storeKey: string; resume: Saved | null; scope: Scope; pack: number }) {
  const nav = useNavigate()
  const byId = useMemo(() => new Map(pool.map((w) => [w.id, w])), [pool])
  const [steps] = useState<Step[]>(() => resume?.steps ?? buildSteps(words, pool))
  const [i, setI] = useState(resume?.i ?? 0)
  const [score, setScore] = useState<Score>(resume?.score ?? {})
  const [done, setDone] = useState<string[]>(resume?.done ?? [])
  const [stepDone, setStepDone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [finished, setFinished] = useState(false)
  const lastIndex = useMemo(() => { const m = new Map<string, number>(); steps.forEach((s, k) => stepIds(s).forEach((id) => m.set(id, k))); return m }, [steps])
  const step = steps[i]
  // the same array for the whole step: Memory and Sort shuffle once, cards never jump around
  const stepWords = useMemo(() => (step && (step.t === 'sort' || step.t === 'memory') ? step.ids.map((id) => byId.get(id)!) : []), [step, byId])

  // remember where she is after every step
  useEffect(() => {
    if (finished) { localStorage.removeItem(storeKey); return }
    localStorage.setItem(storeKey, JSON.stringify({ ids: words.map((w) => w.id), steps, i, score, done } satisfies Saved))
  }, [i, score, done, finished]) // eslint-disable-line react-hooks/exhaustive-deps

  // where she is, for the teacher: “started · step 70/120 · yesterday 19:10” (and the active time).
  // Saved at the start, every 10 steps, on pause and at the end — not on every tap.
  const lastSave = useRef(Date.now())
  const lastAct = useRef(Date.now())
  const active = useRef(0)
  useEffect(() => {
    const t = setInterval(() => { const now = Date.now(); if (now - lastAct.current < 120_000) active.current += now - lastSave.current; lastSave.current = now }, 15_000)
    const bump = () => { lastAct.current = Date.now() }
    window.addEventListener('pointerdown', bump); window.addEventListener('keydown', bump)
    return () => { clearInterval(t); window.removeEventListener('pointerdown', bump); window.removeEventListener('keydown', bump) }
  }, [])
  const saveProgress = (at: number) => {
    const now = Date.now()
    if (now - lastAct.current < 120_000) active.current += now - lastSave.current
    lastSave.current = now
    const ms = Math.round(active.current); active.current = 0
    void saveAttempt(sid, { item_id: `${WW_PROGRESS}${pack}:${scope}`, answer: `${at}/${steps.length}`, correct: false, time_ms: ms, context: 'workout' })
  }
  useEffect(() => { saveProgress(i) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (i > 0 && i % 10 === 0) saveProgress(i) }, [i]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Record one word's first-try result in this step. */
  const mark = (id: string, ok: boolean) => setScore((s) => { const r = s[id] ?? { ok: 0, n: 0 }; return { ...s, [id]: { ok: r.ok + (ok ? 1 : 0), n: r.n + 1 } } })

  /** A word whose last step is done is saved right away (counts even if she leaves later). */
  const saveWords = async (ids: string[], sc: Score) => {
    const { db } = await import('../../lib/db')
    for (const id of ids) {
      const r = sc[id] ?? { ok: 0, n: 1 }
      const ok = r.ok * 2 > r.n
      await saveAttempt(sid, { item_id: `ww:${id}`, answer: `${r.ok}/${r.n}`, correct: ok, time_ms: 0, context: 'workout' })
      const prev = await db.word_progress.get([sid, id])
      const learned = prev?.status === 'learned' || prev?.status === 'known'
      await reviewWord(sid, id, ok ? (learned ? 'review_ok' : 'learned') : (learned ? 'review_fail' : 'not_yet'), 'en_ua', prev)
    }
  }

  const next = () => {
    const finishedIds = stepIds(step).filter((id) => lastIndex.get(id) === i && !done.includes(id))
    if (finishedIds.length) { void saveWords(finishedIds, score); setDone((d) => [...d, ...finishedIds]) }
    setStepDone(false)
    if (i + 1 >= steps.length) { sfx('combo'); saveProgress(steps.length); setFinished(true); return }
    setI(i + 1)
  }

  if (finished) {
    const passed = words.filter((w) => { const r = score[w.id]; return r && r.ok * 2 > r.n })
    const failed = words.filter((w) => !passed.includes(w))
    const allDone = scope !== 'all' && failed.length === 0
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
        <div className="top-bar flex items-center gap-3">
          <button onClick={() => nav('/')} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
          <div className="h-title flex-1 text-xl">Word workout</div>
        </div>
        <div className="pop my-auto py-8 text-center">
          <div className="eyebrow">Workout done</div>
          <div className="h-display mt-3 text-6xl">{passed.length}/{words.length}</div>
          <div className="mt-1 font-bold uppercase tracking-wider">words learned</div>
          {failed.length > 0 && (
            <div className="mx-auto mt-6 max-w-sm rounded-3xl border border-line p-4 text-left" lang="uk">
              <div className="eyebrow mb-2">Ще не тримаються · повернуться завтра</div>
              <ul className="space-y-1 text-sm">{failed.map((w) => <li key={w.id}><b>{target(w)}</b> <span className="text-muted">— {w.ua}</span></li>)}</ul>
            </div>
          )}
          {allDone && (
            <div className="pop mx-auto mt-6 max-w-sm rounded-3xl bg-matcha p-5 text-ink" lang="uk">
              <div className="text-lg font-black">Week {pack} words ✓ 100%</div>
              <p className="mt-1 text-sm">Хочеш закріпити? Такий самий workout по всіх {pool.length} словах тижня — можна частинами.</p>
              <button className="btn btn-dark mt-3" onClick={() => nav(`/workout?pack=${pack}&scope=all`, { replace: true })}>Workout all {pool.length} words</button>
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-dark">Back to Today</Link>
            {failed.length > 0 && <button className="btn btn-ghost" onClick={() => nav(`/workout?pack=${pack}&scope=${scope === 'all' ? 'left' : scope}&r=${Date.now()}`, { replace: true })}>Again with these words</button>}
          </div>
        </div>
      </div>
    )
  }

  const [title, hint] = STEP_UA[step.t]
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-2">
        <button onClick={() => setLeaving(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / steps.length) * 100}%` }} /></div>
        <span className="text-sm font-bold tabular-nums">{i + 1}/{steps.length}</span>
      </div>
      <div className="mt-4">
        <div className="eyebrow">{['sort', 'memory', 'gap', 'puzzle', 'letters'].indexOf(step.t) + 1}/5 · {title}</div>
        <p className="mt-1 text-sm font-semibold" lang="uk">{hint}</p>
      </div>
      <div key={i} className="pop my-auto py-4">
        {step.t === 'sort' && <SortStep words={stepWords} onMark={mark} onDone={() => setStepDone(true)} />}
        {step.t === 'memory' && <MemoryStep words={stepWords} onMark={mark} onDone={() => setStepDone(true)} />}
        {step.t === 'gap' && <GapStep word={byId.get(step.id)!} options={step.options} onMark={mark} onDone={() => setStepDone(true)} />}
        {step.t === 'puzzle' && <PuzzleStep word={byId.get(step.id)!} step={step} onMark={mark} onDone={() => setStepDone(true)} />}
        {step.t === 'letters' && <LettersStep word={byId.get(step.id)!} onMark={mark} onDone={() => setStepDone(true)} />}
      </div>
      <div className="safe-bottom pb-2">
        {stepDone && <button className="btn btn-dark w-full !min-h-14" onClick={next} autoFocus>Next →</button>}
      </div>
      {leaving && (
        <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-3 md:place-items-center" onClick={() => setLeaving(false)}>
          <div className="pop w-full max-w-sm rounded-3xl bg-bg p-5 text-center shadow-2xl ring-1 ring-line" onClick={(e) => e.stopPropagation()} lang="uk">
            <div className="text-3xl">⏸</div>
            <div className="h-title mt-2 text-xl">Пауза — прогрес збережено</div>
            <p className="mt-2 text-sm text-muted">Наступного разу продовжиш з кроку {i + 1} з {steps.length}. Слова, які ти вже пройшла повністю ({done.length}), уже зараховані.</p>
            <div className="mt-5 flex flex-col gap-2">
              <button className="btn btn-dark" onClick={() => { saveProgress(i); nav('/') }}>Leave for now</button>
              <button className="btn btn-ghost" onClick={() => setLeaving(false)}>Keep going</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------- shared drag helper: press a chip, move, drop on a target with data-drop ---------- */

function useDrag(onDrop: (item: string, target: string) => void) {
  const [drag, setDrag] = useState<{ item: string; label: string; x: number; y: number } | null>(null)
  const start = (e: React.PointerEvent, item: string, label: string) => {
    const x0 = e.clientX, y0 = e.clientY
    let moved = false
    const move = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) moved = true
      if (moved) { ev.preventDefault(); setDrag({ item, label, x: ev.clientX, y: ev.clientY }) }
    }
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
      setDrag(null)
      if (!moved) return
      const t = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest('[data-drop]') as HTMLElement | null
      if (t?.dataset.drop) onDrop(item, t.dataset.drop)
    }
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up)
  }
  const ghost = drag && (
    <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rotate-3 rounded-2xl bg-orange px-4 py-2 font-black text-ink shadow-2xl" style={{ left: drag.x, top: drag.y }}>{drag.label}</div>
  )
  return { start, ghost, dragging: drag?.item ?? null }
}

/* 1 · Sort into part-of-speech columns (drag, or tap the word and then the column) */
function SortStep({ words, onMark, onDone }: { words: Word[]; onMark: (id: string, ok: boolean) => void; onDone: () => void }) {
  const cols = useMemo(() => {
    const own = [...new Set(words.map((w) => WORKOUT[w.id].pos))]
    const fill = (['noun', 'verb', 'adjective', 'adverb'] as WPos[]).filter((p) => !own.includes(p))
    return [...own, ...fill].slice(0, Math.max(4, own.length))
  }, [words])
  const [placed, setPlaced] = useState<Record<string, string>>({})
  const [tried, setTried] = useState<Set<string>>(new Set())
  const [sel, setSel] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const put = (id: string, col: string) => {
    if (placed[id]) return
    const ok = WORKOUT[id].pos === col
    if (!tried.has(id)) { onMark(id, ok); setTried(new Set(tried).add(id)) }
    if (ok) {
      sfx('ok'); buzz('ok')
      const np = { ...placed, [id]: col }; setPlaced(np); setSel(null)
      if (Object.keys(np).length === words.length) onDone()
    } else { sfx('no'); buzz('no'); setSel(null); setWrong(id); setTimeout(() => setWrong(null), 450) }
  }
  const { start, ghost } = useDrag((id, col) => put(id, col))
  return (
    <div>
      <div className="flex min-h-14 flex-wrap justify-center gap-2">
        {words.filter((w) => !placed[w.id]).map((w) => (
          <button key={w.id} onPointerDown={(e) => start(e, w.id, target(w))} onClick={() => setSel(sel === w.id ? null : w.id)}
            className={`touch-none select-none rounded-2xl border-2 px-4 py-2.5 text-lg font-black transition ${sel === w.id ? 'border-orange bg-orange text-ink' : 'border-fg bg-card'} ${wrong === w.id ? 'shake !border-orange-700' : ''}`}>{target(w)}</button>
        ))}
      </div>
      <div className={`mt-6 grid gap-2 ${cols.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {cols.map((c) => (
          <div key={c} data-drop={c} onClick={() => sel && put(sel, c)}
            className={`min-h-28 rounded-2xl border-2 border-dashed p-2 transition ${sel ? 'border-orange bg-orange/5' : 'border-line'}`}>
            <div className="text-center text-xs font-black uppercase tracking-wider">{POS_EN[c]}</div>
            <div className="text-center text-[10px] text-muted" lang="uk">{POS_UA[c]}</div>
            <div className="mt-2 flex flex-wrap justify-center gap-1">
              {words.filter((w) => placed[w.id] === c).map((w) => <span key={w.id} className="pop rounded-xl bg-matcha px-2 py-1 text-xs font-bold text-ink">{target(w)}</span>)}
            </div>
          </div>
        ))}
      </div>
      {ghost}
    </div>
  )
}

/* 2 · Memory: open two cards; a pair (word ↔ meaning) stays open, others close again */
function MemoryStep({ words, onMark, onDone }: { words: Word[]; onMark: (id: string, ok: boolean) => void; onDone: () => void }) {
  const [cards] = useState(() => shuffle(words.flatMap((w) => [{ key: `${w.id}:en`, id: w.id, text: target(w), lang: 'en' }, { key: `${w.id}:ua`, id: w.id, text: w.ua, lang: 'uk' }])))
  const [open, setOpen] = useState<string[]>([])
  const [matched, setMatched] = useState<Set<string>>(new Set())
  const fails = useRef<Record<string, number>>({})
  const tap = (key: string) => {
    if (open.length === 2 || open.includes(key) || matched.has(key.split(':')[0])) return
    sfx('flip')
    const o = [...open, key]
    setOpen(o)
    if (o.length < 2) return
    const [a, b] = o.map((k) => k.split(':')[0])
    if (a === b) {
      const m = new Set(matched).add(a); setMatched(m); setOpen([]); sfx('ok'); buzz('ok')
      onMark(a, (fails.current[a] ?? 0) <= 1)
      if (m.size === words.length) onDone()
    } else {
      fails.current[a] = (fails.current[a] ?? 0) + 1; fails.current[b] = (fails.current[b] ?? 0) + 1
      setTimeout(() => setOpen([]), 800)
    }
  }
  return (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
      {cards.map((c) => {
        const isOpen = open.includes(c.key) || matched.has(c.id)
        return (
          <button key={c.key} onClick={() => tap(c.key)} className="h-24 [perspective:800px]" aria-label={isOpen ? c.text : 'card'}>
            <div className="relative h-full w-full transition-transform duration-300 [transform-style:preserve-3d]" style={{ transform: isOpen ? 'rotateY(180deg)' : 'none' }}>
              <div className="absolute inset-0 grid place-items-center rounded-2xl border-2 border-line bg-card text-2xl [backface-visibility:hidden]">?</div>
              <div lang={c.lang} className={`absolute inset-0 grid place-items-center rounded-2xl p-2 text-center text-sm font-bold [backface-visibility:hidden] [transform:rotateY(180deg)] ${matched.has(c.id) ? 'bg-matcha text-ink' : 'border-2 border-orange bg-bg'}`}>{c.text}</div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

/* 3 · Drag the word into the gap of a test sentence (or tap it) */
function GapStep({ word, options, onMark, onDone }: { word: Word; options: string[]; onMark: (id: string, ok: boolean) => void; onDone: () => void }) {
  const e = WORKOUT[word.id]
  const t = target(word)
  const [put, setPut] = useState<string | null>(null)
  const [first, setFirst] = useState(true)
  const [wrong, setWrong] = useState<string | null>(null)
  const drop = (o: string) => {
    if (put) return
    const ok = o === t
    if (first) { onMark(word.id, ok); setFirst(false) }
    if (ok) { setPut(o); sfx('ok'); buzz('ok'); playWord(word); onDone() } else { sfx('no'); buzz('no'); setWrong(o); setTimeout(() => setWrong(null), 450) }
  }
  const { start, ghost } = useDrag((o) => drop(o))
  const [a, b] = e.gap.split('___')
  return (
    <div>
      <p className="text-center text-xl font-semibold leading-relaxed md:text-2xl">
        {a}
        <span data-drop="gap" className={`mx-1 inline-block min-w-24 rounded-xl border-2 px-2 align-middle ${put ? 'border-matcha bg-matcha text-ink' : 'border-dashed border-orange text-transparent'}`}>{put ? e.ans : '____'}</span>
        {b}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-2">
        {options.map((o) => (
          <button key={o} disabled={!!put} onPointerDown={(ev) => start(ev, o, o)} onClick={() => drop(o)}
            className={`touch-none select-none rounded-2xl border-2 px-4 py-2.5 font-black transition ${put === o ? 'opacity-0' : put ? 'opacity-30' : 'border-fg bg-card'} ${wrong === o ? 'shake !border-orange-700' : ''}`}>{o}</button>
        ))}
      </div>
      {ghost}
    </div>
  )
}

/* 4 · Puzzle: snap the right affix piece onto the root; then one line on what the affix means */
function PuzzleStep({ word, step, onMark, onDone }: { word: Word; step: Extract<Step, { t: 'puzzle' }>; onMark: (id: string, ok: boolean) => void; onDone: () => void }) {
  const [put, setPut] = useState<string | null>(null)
  const [first, setFirst] = useState(true)
  const [wrong, setWrong] = useState<string | null>(null)
  const prefix = step.piece.endsWith('-')
  const drop = (p: string) => {
    if (put) return
    const ok = p === step.piece
    if (first) { onMark(word.id, ok); setFirst(false) }
    if (ok) { setPut(p); sfx('ok'); buzz('ok'); onDone() } else { sfx('no'); buzz('no'); setWrong(p); setTimeout(() => setWrong(null), 450) }
  }
  const { start, ghost } = useDrag((p) => drop(p))
  const note = put ? affixNote(step.piece) : null
  const art = /^[aeiou]/.test(step.ask) ? 'an' : 'a'
  // jigsaw look: the root has a notch, the piece has a tab that fits it
  const Piece = ({ text, side }: { text: string; side: 'left' | 'right' }) => (
    <span className="relative inline-flex h-14 items-center rounded-xl bg-orange px-4 text-2xl font-black text-ink shadow">
      <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-orange ${side === 'right' ? '-left-2.5' : '-right-2.5'}`} />
      <span className="relative">{text.replace('-', '')}</span>
    </span>
  )
  return (
    <div className="text-center">
      <p className="text-sm font-bold" lang="uk">Make {art} <b className="text-accent">{step.ask}</b> · {POS_UA[step.ask]}</p>
      <div className="mt-6 flex items-center justify-center gap-1">
        {prefix && (put ? <Piece text={put} side="left" /> : <span data-drop="slot" className="grid h-14 w-24 place-items-center rounded-xl border-2 border-dashed border-orange text-orange">?</span>)}
        <span className="relative inline-flex h-14 items-center rounded-xl bg-fg px-5 text-2xl font-black text-bg">
          {!prefix && !put && <span className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-bg" />}
          {prefix && !put && <span className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-bg" />}
          {step.root.toLowerCase()}
        </span>
        {!prefix && (put ? <Piece text={put} side="right" /> : <span data-drop="slot" className="grid h-14 w-24 place-items-center rounded-xl border-2 border-dashed border-orange text-orange">?</span>)}
      </div>
      {put && <div className="pop mt-4 text-2xl font-black">= {step.result}</div>}
      {note && <p className="pop mx-auto mt-2 max-w-sm text-sm text-muted" lang="uk">{step.piece} — {note}</p>}
      {!put && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {step.pieces.map((p) => (
            <button key={p} onPointerDown={(ev) => start(ev, p, p)} onClick={() => drop(p)}
              className={`touch-none select-none ${wrong === p ? 'shake' : ''}`}><Piece text={p} side={prefix ? 'left' : 'right'} /></button>
          ))}
        </div>
      )}
      {ghost}
    </div>
  )
}

/* 5 · Build the word from letter tiles (laptop: typing works too) */
function LettersStep({ word, onMark, onDone }: { word: Word; onMark: (id: string, ok: boolean) => void; onDone: () => void }) {
  const answer = target(word).split(/[/,;]/)[0].trim()
  const long = answer.length > 16
  const [tiles] = useState(() => shuffle([...answer.toLowerCase()].map((ch, k) => ({ k, ch: ch === ' ' ? '␣' : ch }))))
  const [picked, setPicked] = useState<number[]>([])
  const [typed, setTyped] = useState('')
  const [res, setRes] = useState<null | boolean>(null)
  const built = picked.map((k) => tiles.find((t) => t.k === k)!.ch.replace('␣', ' ')).join('')
  const check = (val: string) => {
    if (res !== null) return
    const ok = checkTyped(val, word.en)
    setRes(ok); onMark(word.id, ok); sfx(ok ? 'ok' : 'no'); buzz(ok ? 'ok' : 'no'); playWord(word); onDone()
  }
  useEffect(() => { if (!long && picked.length === answer.length) check(built) }, [picked.length]) // eslint-disable-line react-hooks/exhaustive-deps
  // keyboard: letters pick the matching tile
  useEffect(() => {
    if (long) return
    const h = (e: KeyboardEvent) => {
      if (res !== null) return
      if (e.key === 'Backspace') { setPicked((p) => p.slice(0, -1)); return }
      const ch = e.key === ' ' ? '␣' : e.key.toLowerCase()
      const tile = tiles.find((t) => t.ch === ch && !picked.includes(t.k))
      if (tile) setPicked((p) => [...p, tile.k])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  return (
    <div className="text-center">
      <div lang="uk" className="h-title text-3xl md:text-4xl">{word.ua}</div>
      {long ? (
        <form className="mt-6" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) check(typed) }}>
          <input autoFocus value={typed} onChange={(e) => res === null && setTyped(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false}
            className={`field text-center text-xl ${res === null ? '' : res ? '!border-matcha bg-matcha-100' : '!border-orange-700'}`} placeholder="type in English" />
          {res === null && <button className="btn btn-primary mt-3">Check</button>}
        </form>
      ) : (<>
        {/* one group per word: a word never breaks across lines */}
        <div className="mt-6 flex min-h-14 flex-wrap justify-center gap-x-4 gap-y-2">
          {wordRanges(answer).map(([from, to]) => (
            <span key={from} className="flex gap-1.5">
              {Array.from({ length: to - from }, (_, j) => {
                const k = from + j
                const ch = built[k]
                return <button key={k} onClick={() => res === null && setPicked(picked.slice(0, k))}
                  className={`grid h-12 w-9 place-items-center rounded-xl border-2 text-xl font-black uppercase ${res === null ? (ch ? 'border-fg bg-card' : 'border-line') : res ? 'border-matcha bg-matcha text-ink' : 'border-orange-700 bg-orange-100 text-ink'}`}>{ch === ' ' ? '' : ch ?? ''}</button>
              })}
            </span>
          ))}
        </div>
        {res === null && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {tiles.map((t) => <button key={t.k} disabled={picked.includes(t.k)} onClick={() => setPicked([...picked, t.k])}
              className="grid h-12 w-12 place-items-center rounded-xl bg-fg text-xl font-black text-bg shadow transition disabled:scale-75 disabled:opacity-10">{t.ch}</button>)}
          </div>
        )}
      </>)}
      {res === false && <p className="pop mt-4 text-sm" lang="uk">Правильно: <b className="text-lg text-accent">{answer}</b></p>}
      {res === true && <p className="pop mt-4 text-lg font-black text-accent">✓</p>}
    </div>
  )
}

