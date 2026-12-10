import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useAllWords, useProgressMap } from '../../lib/hooks'
import { reviewWord, saveAttempt } from '../../lib/repo'
import { checkTyped, PACKS, shuffle } from '../../lib/words'
import { playWord } from '../../lib/speech'
import type { Word } from '../../lib/types'
import { WORKOUT, family, POS_UA, type WPos } from '../../content/workout'
import { target } from './games/gamePool'
import { FlipCard } from './Study'
import { sfx, useCombo, ComboBadge } from './games/kit'

/* Word workout: every word goes through up to five short exercises —
     1 part of speech · 2 meaning (EN → UA) · 3 the gap in a test sentence · 4 another form of the word · 5 spell it (UA → EN).
   The rounds go exercise by exercise, so the same word never comes twice in a row.
   A word counts as learned when more than half of its exercises were right.
   /workout?pack=1&scope=weak|all[&cards=1]  — weak: the words still “not yet”; all: every word of the week. */

type Kind = 'pos' | 'meaning' | 'gap' | 'form' | 'spell'
interface Ex { kind: Kind; word: Word; prompt: string; sub?: string; options?: string[]; answer: string; reveal?: string }

const KIND_UA: Record<Kind, string> = { pos: 'Частина мови', meaning: 'Значення', gap: 'Пропуск у реченні', form: 'Інша форма', spell: 'Напиши слово' }
const ALL_POS: WPos[] = ['noun', 'verb', 'adjective', 'adverb', 'linker', 'phrase', 'phrasal verb']

function buildExercises(words: Word[], pool: Word[]): Ex[] {
  const others = (w: Word) => shuffle(pool.filter((x) => x.id !== w.id))
  const byRound: Ex[][] = [[], [], [], [], []]
  for (const w of words) {
    const e = WORKOUT[w.id]
    const t = target(w)
    if (e) {
      const posOpts = shuffle([e.pos, ...shuffle(ALL_POS.filter((p) => p !== e.pos)).slice(0, 3)])
      byRound[0].push({ kind: 'pos', word: w, prompt: t, sub: 'Яка це частина мови?', options: posOpts, answer: e.pos })
    }
    byRound[1].push({ kind: 'meaning', word: w, prompt: t, sub: 'Що це означає?', options: shuffle([w.ua, ...others(w).filter((x) => x.ua !== w.ua).slice(0, 3).map((x) => x.ua)]), answer: w.ua })
    if (e) {
      const same = others(w).filter((x) => WORKOUT[x.id]?.pos === e.pos)
      const distract = [...same, ...others(w)].map(target).filter((x, k, a) => x !== t && a.indexOf(x) === k).slice(0, 3)
      byRound[2].push({ kind: 'gap', word: w, prompt: e.gap, sub: 'Яке слово пасує в пропуск?', options: shuffle([t, ...distract]), answer: t, reveal: e.gap.replace('___', e.ans) })
      const fam = family(e)
      // ask for a form whose part of speech is unique in the family and is not the card's own word
      const counts = fam.reduce((m, [, p]) => m.set(p, (m.get(p) ?? 0) + 1), new Map<string, number>())
      const ask = fam.find(([f, p]) => f.toLowerCase() !== t.toLowerCase() && counts.get(p) === 1)
      if (fam.length >= 3 && ask) {
        const base = fam.find(([f]) => f.toLowerCase() !== ask[0].toLowerCase())![0]
        byRound[3].push({ kind: 'form', word: w, prompt: `${base} → ${ask[1]}?`, sub: `Яка форма — ${POS_UA[ask[1]] ?? ask[1]}?`, options: shuffle(fam.map(([f]) => f)).slice(0, 4), answer: ask[0] })
      }
    }
    byRound[4].push({ kind: 'spell', word: w, prompt: w.ua, sub: 'Напиши англійською', answer: t })
  }
  // make sure the right answer is among the options after slicing
  for (const ex of byRound[3]) if (!ex.options!.includes(ex.answer)) ex.options![0] = ex.answer
  return byRound.flatMap((r) => shuffle(r))
}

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
  const scope = (params.get('scope') ?? 'weak') as 'weak' | 'all'
  const withCards = params.get('cards') === '1'
  const all = useAllWords(sid)
  const map = useProgressMap(sid)
  const info = PACKS.find((p) => p.pack === pack)
  const packWords = useMemo(() => all.filter((w) => w.pack === pack), [all, pack])
  const weak = packWords.filter((w) => ['not_yet', 'new'].includes(map.get(w.id)?.status ?? 'new'))
  const [words, setWords] = useState<Word[] | null>(null)
  useEffect(() => { if (!words && packWords.length) setWords(scope === 'weak' && weak.length ? weak : packWords) }, [packWords.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<'intro' | 'cards' | 'ex' | 'done'>(withCards ? 'cards' : 'intro')
  if (!words || !info) return null
  const notYet = weak.filter((w) => map.get(w.id)?.status === 'not_yet').length
  const fresh = weak.length - notYet

  if (phase === 'cards') return <Preview words={words} onDone={() => setPhase('ex')} />
  if (phase === 'ex') return <Run sid={sid} words={words} pool={packWords} onDone={() => setPhase('done')} scope={scope} pack={pack} />
  if (phase === 'done') return null

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">Word workout</div>
      </div>
      <div className="my-auto py-8">
        <div className="eyebrow">Week {info.week} · pack {pack} · {info.title}</div>
        <h1 className="h-display mt-2 text-4xl md:text-5xl">{scope === 'weak' ? 'Finish the week' : 'All words of the week'}<span className="text-orange">.</span></h1>
        {scope === 'weak' ? (
          <p className="mt-3 text-lg font-semibold" lang="uk">
            Не зроблено: {notYet > 0 && <>{notYet} {notYet === 1 ? 'слово позначене' : 'слів позначені'} «Not yet»</>}{notYet > 0 && fresh > 0 && ' і '}{fresh > 0 && <>{fresh} ще не відкрит{fresh === 1 ? 'е' : 'і'}</>}.
          </p>
        ) : <p className="mt-3 text-lg font-semibold" lang="uk">Усі {words.length} слів тижня — п’ять коротких вправ на кожне.</p>}
        <details className="mt-4 rounded-2xl border border-line bg-card">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold">Показати слова ({words.length}) ▾</summary>
          <ul className="flex flex-wrap gap-1.5 px-4 pb-4">
            {words.map((w) => <li key={w.id} className="rounded-full border border-line px-2.5 py-1 text-xs"><b>{target(w)}</b> <span className="text-muted" lang="uk">— {w.ua}</span></li>)}
          </ul>
        </details>
        <p className="mt-4 text-sm text-muted" lang="uk">Частина мови → значення → пропуск у реченні → інша форма → написати слово. Слово зараховується, коли правильно більше половини вправ.</p>
        <div className="mt-8 flex flex-col gap-3">
          <button className="btn btn-primary !min-h-14 text-lg" onClick={() => setPhase('ex')} autoFocus>💪 Start workout · ≈ {Math.max(3, Math.round(words.length * 1.5))} min</button>
          <button className="btn btn-ghost" onClick={() => setPhase('cards')}>Look through the cards first</button>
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
      <div className="mt-4 flex items-center justify-between"><span className="eyebrow">Cards · then the workout</span></div>
      <FlipCard key={w.id} word={w} mode="en_ua" flipped={flipped} sound onFlip={() => setFlipped(!flipped)} isReview onSwipe={() => next()} />
      <div className="safe-bottom mt-auto grid grid-cols-2 gap-3 pb-2">
        <button className="btn btn-ghost !min-h-14" onClick={onDone}>Skip to workout</button>
        <button className="btn btn-primary !min-h-14" onClick={next}>{i + 1 >= words.length ? 'Workout →' : 'Next →'}</button>
      </div>
    </div>
  )
}

function Run({ sid, words, pool, onDone, scope, pack }: { sid: string; words: Word[]; pool: Word[]; onDone: () => void; scope: 'weak' | 'all'; pack: number }) {
  const nav = useNavigate()
  const exercises = useMemo(() => buildExercises(words, pool), [words, pool])
  const [i, setI] = useState(0)
  const [pick, setPick] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [score, setScore] = useState<Record<string, { ok: number; n: number }>>({})
  const [result, setResult] = useState<null | { passed: Word[]; failed: Word[] }>(null)
  const combo = useCombo()
  const t0 = useRef(Date.now())
  const ex = exercises[i]
  const answered = pick !== null

  const check = (value: string) => {
    if (answered) return
    const ok = ex.kind === 'spell' ? checkTyped(value, ex.word.en) : value === ex.answer
    setPick(value)
    if (ok) combo.hit(); else combo.miss()
    setScore((s) => { const r = s[ex.word.id] ?? { ok: 0, n: 0 }; return { ...s, [ex.word.id]: { ok: r.ok + (ok ? 1 : 0), n: r.n + 1 } } })
    if (ex.kind === 'gap' || ex.kind === 'spell') playWord(ex.word)
  }

  const finish = async (sc: Record<string, { ok: number; n: number }>) => {
    const passed: Word[] = [], failed: Word[] = []
    for (const w of words) {
      const r = sc[w.id] ?? { ok: 0, n: 1 }
      const ok = r.ok * 2 > r.n // more than half right
      ;(ok ? passed : failed).push(w)
      await saveAttempt(sid, { item_id: `ww:${w.id}`, answer: `${r.ok}/${r.n}`, correct: ok, time_ms: 0, context: 'workout' })
    }
    // progress: a passed word is learned (or a successful review); a failed one comes back tomorrow
    const { db } = await import('../../lib/db')
    for (const w of words) {
      const prev = await db.word_progress.get([sid, w.id])
      const learned = prev?.status === 'learned' || prev?.status === 'known'
      if (passed.includes(w)) await reviewWord(sid, w.id, learned ? 'review_ok' : 'learned', 'en_ua', prev)
      else await reviewWord(sid, w.id, learned ? 'review_fail' : 'not_yet', 'en_ua', prev)
    }
    sfx(failed.length ? 'ok' : 'combo')
    setResult({ passed, failed })
  }

  const next = () => {
    const ni = i + 1
    setPick(null); setTyped('')
    if (ni >= exercises.length) { void finish(score); return }
    setI(ni)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (result) return
      if (answered && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return }
      if (!answered && ex.options) { const k = '1234'.indexOf(e.key); if (k >= 0 && ex.options[k]) check(ex.options[k]) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (result) {
    const allDone = scope === 'weak' && result.failed.length === 0
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
        <div className="top-bar flex items-center gap-3">
          <button onClick={() => nav('/')} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
          <div className="h-title flex-1 text-xl">Word workout</div>
        </div>
        <div className="pop my-auto py-8 text-center">
          <div className="eyebrow">Workout done · {Math.round((Date.now() - t0.current) / 60000)} min</div>
          <div className="h-display mt-3 text-6xl">{result.passed.length}/{words.length}</div>
          <div className="mt-1 font-bold uppercase tracking-wider">words learned</div>
          {result.failed.length > 0 && (
            <div className="mx-auto mt-6 max-w-sm rounded-3xl border border-line p-4 text-left" lang="uk">
              <div className="eyebrow mb-2">Ще не тримаються · повернуться завтра</div>
              <ul className="space-y-1 text-sm">{result.failed.map((w) => <li key={w.id}><b>{target(w)}</b> <span className="text-muted">— {w.ua}</span></li>)}</ul>
            </div>
          )}
          {allDone && (
            <div className="pop mx-auto mt-6 max-w-sm rounded-3xl bg-matcha p-5 text-ink" lang="uk">
              <div className="text-lg font-black">Week {PACKS.find((p) => p.pack === pack)?.week} words ✓ 100%</div>
              <p className="mt-1 text-sm">Хочеш закріпити? Такий самий workout по всіх {pool.length} словах тижня.</p>
              <button className="btn btn-dark mt-3" onClick={() => { nav(`/workout?pack=${pack}&scope=all`, { replace: true }) }}>Workout all {pool.length} words</button>
            </div>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn btn-dark">Back to Today</Link>
            {result.failed.length > 0 && <button className="btn btn-ghost" onClick={() => { nav(`/workout?pack=${pack}&scope=weak&r=${Date.now()}`, { replace: true }) }}>Again with these words</button>}
          </div>
        </div>
      </div>
    )
  }

  const right = ex.kind === 'spell' ? (answered && checkTyped(pick!, ex.word.en)) : pick === ex.answer
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-2">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / exercises.length) * 100}%` }} /></div>
        <ComboBadge streak={combo.streak} />
        <span className="text-sm font-bold tabular-nums">{i + 1}/{exercises.length}</span>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="eyebrow">{['pos', 'meaning', 'gap', 'form', 'spell'].indexOf(ex.kind) + 1}/5 · {KIND_UA[ex.kind]}</span>
      </div>
      <div className="my-auto py-6">
        <div key={i} className="pop text-center">
          <p className="text-sm text-muted" lang="uk">{ex.sub}</p>
          {ex.kind === 'gap'
            ? <p className="mx-auto mt-3 max-w-lg text-xl font-semibold leading-relaxed md:text-2xl">{answered ? <>{ex.reveal!.split(WORKOUT[ex.word.id].ans)[0]}<b className={`rounded px-1 ${right ? 'bg-matcha text-ink' : 'bg-orange text-ink'}`}>{WORKOUT[ex.word.id].ans}</b>{ex.reveal!.split(WORKOUT[ex.word.id].ans).slice(1).join(WORKOUT[ex.word.id].ans)}</> : ex.prompt}</p>
            : <div lang={ex.kind === 'spell' ? 'uk' : 'en'} className="h-title mt-3 break-words text-3xl md:text-4xl">{ex.prompt}</div>}
        </div>
        {ex.options ? (
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {ex.options.map((o, k) => {
              const st = !answered ? 'border-line bg-card hover:border-fg' : o === ex.answer ? 'border-matcha bg-matcha text-ink' : o === pick ? 'shake border-orange-700 bg-orange-100 text-ink' : 'border-line opacity-40'
              return (
                <button key={o + k} onClick={() => check(o)} lang={ex.kind === 'meaning' ? 'uk' : 'en'} className={`flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 text-left font-bold transition-colors ${st}`}>
                  <span className="kbd hidden md:inline">{k + 1}</span>{ex.kind === 'pos' ? <span>{o} <span className="text-xs font-semibold opacity-60" lang="uk">· {POS_UA[o]}</span></span> : o}
                </button>
              )
            })}
          </div>
        ) : (
          <form className="mt-8 flex flex-col items-center gap-3" onSubmit={(e) => { e.preventDefault(); if (!answered && typed.trim()) check(typed) }}>
            <input autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" value={typed} onChange={(e) => !answered && setTyped(e.target.value)}
              className={`field text-center text-2xl ${answered ? (right ? '!border-matcha bg-matcha-100' : 'shake !border-orange-700') : ''}`} placeholder={`${ex.answer[0]}…`} />
            {!answered && <button className="btn btn-primary">Check</button>}
          </form>
        )}
        {answered && (
          <div className="pop mt-5 text-center" lang="uk">
            {right ? <span className="text-lg font-black text-accent">✓ Right</span>
              : <span className="text-sm">Правильно: <b className="text-lg text-accent">{ex.kind === 'pos' ? `${ex.answer} · ${POS_UA[ex.answer]}` : ex.answer}</b></span>}
          </div>
        )}
      </div>
      <div className="safe-bottom pb-2">
        {answered && <button className="btn btn-dark w-full !min-h-14" onClick={next} autoFocus>Next → <span className="kbd ml-1 hidden md:inline">Enter</span></button>}
      </div>
    </div>
  )
}
