import { useCallback, useEffect, useRef, useState } from 'react'
import { useBack } from '../../../ui/Back'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { saveAttempt } from '../../../lib/repo'
import { LETTERS, type McqItem } from '../../../lib/items'
import { expectedValue, expectedValuePair, round2 } from '../../../lib/scoring'
import type { AttemptContext } from '../../../lib/types'
import { Ua } from '../../../ui/kit'
import AudioPanel from './AudioPanel'
import { NextUp } from '../../../ui/WeekTodo'
import { Explain, FeedbackModal } from '../../../ui/Explain'
import TrapNote from '../../../ui/TrapNote'
import { ChartView, GridScratch } from './GapVisuals'

interface Result { item: McqItem; choice: number | null; choice2?: number | null; eliminated: number; correct: boolean }
const LETTERS2 = ['E', 'F', 'G', 'H'] as const

/**
 * SCIO-style multiple-choice practice.
 * - cross out options (✕ / Shift+1–4) — trains the “crossed one out → answer” rule
 * - +1 / −⅓ / 0 scoring in the summary
 * - passage beside the question on wide screens
 */
export default function McqDrill({ items, title, context, strategy = true, backTo = '/train', liveScore = false, seconds, headerExtra }: {
  headerExtra?: React.ReactNode
  items: McqItem[]; title: string; context: AttemptContext; strategy?: boolean; backTo?: string
  /** Bet or pass: show the running SCIO score */
  liveScore?: boolean
  /** Clock challenge: total time limit */
  seconds?: number
}) {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const back = useBack(backTo)
  const [i, setI] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [crossed, setCrossed] = useState<Set<number>>(new Set())
  const [choice2, setChoice2] = useState<number | null>(null)
  const [crossed2, setCrossed2] = useState<Set<number>>(new Set())
  const [checked, setChecked] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [fb, setFb] = useState(false)
  const t0 = useRef(Date.now())
  const item = items[i]
  const [left, setLeft] = useState(seconds ?? 0)
  const timeUp = !!seconds && left <= 0
  const done = i >= items.length || timeUp
  useEffect(() => {
    if (!seconds || done) return
    const tm = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(tm)
  }, [seconds, left, done])
  const running = results.reduce((a, r) => a + (r.correct ? 1 : r.choice == null ? 0 : -1 / 3), 0)

  const reset = () => { setChoice(null); setCrossed(new Set()); setChoice2(null); setCrossed2(new Set()); setChecked(false); setFb(false); t0.current = Date.now() }

  const toggleCross = useCallback((k: number, second = false) => {
    if (checked) return
    const setX = second ? setCrossed2 : setCrossed
    setX((c) => { const n = new Set(c); if (n.has(k)) n.delete(k); else n.add(k); return n })
    ;(second ? setChoice2 : setChoice)((ch) => (ch === k ? null : ch))
  }, [checked])

  const check = useCallback(async (skip = false) => {
    if (checked || !item) return
    const ch = skip ? null : choice
    const ch2 = skip ? null : choice2
    if (!skip && (ch == null || (item.pair && ch2 == null))) return
    const correct = ch === item.answer && (!item.pair || ch2 === item.pair.answer)
    // for pairs, the weaker side decides whether it was a blind guess
    const elim = item.pair ? Math.min(crossed.size, crossed2.size) : crossed.size
    setChecked(true)
    setFb(true)
    setResults((r) => [...r, { item, choice: ch, choice2: ch2, eliminated: elim, correct }])
    await saveAttempt(sid, { item_id: item.id, answer: ch == null ? '' : item.pair ? `${ch}|${ch2}` : String(ch), correct, skipped: ch == null, eliminated: elim, time_ms: Date.now() - t0.current, context })
  }, [checked, item, choice, choice2, crossed, crossed2, sid, context])

  const next = useCallback(() => { setI((x) => x + 1); reset() }, [])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (done) return
      if (fb && (e.key === 'Enter' || e.key === 'Escape')) return
      const digit = '1234'.indexOf(e.key)
      const shiftDigit = '!@#$'.indexOf(e.key)
      const letter = 'abcd'.indexOf(e.key.toLowerCase())
      const digit2 = '5678'.indexOf(e.key)
      const shift2 = '%^&*'.indexOf(e.key)
      if (item?.pair && e.shiftKey && (shift2 >= 0 || digit2 >= 0)) { e.preventDefault(); toggleCross(shift2 >= 0 ? shift2 : digit2, true); return }
      if (item?.pair && !checked && (digit2 >= 0 || 'efgh'.indexOf(e.key.toLowerCase()) >= 0) && !e.metaKey && !e.ctrlKey) {
        const k = digit2 >= 0 ? digit2 : 'efgh'.indexOf(e.key.toLowerCase())
        if (!crossed2.has(k)) setChoice2(k)
        return
      }
      if (e.shiftKey && (shiftDigit >= 0 || digit >= 0)) { e.preventDefault(); toggleCross(shiftDigit >= 0 ? shiftDigit : digit); return }
      if (!checked && (digit >= 0 || (letter >= 0 && !e.metaKey && !e.ctrlKey))) {
        const k = digit >= 0 ? digit : letter
        if (!crossed.has(k)) setChoice(k)
        return
      }
      if (e.key === 'Enter') { e.preventDefault(); if (checked) next(); else void check() }
      if (e.key.toLowerCase() === 's' && !checked && e.key !== 'S') void check(true)
      if (e.key === 'Escape') back()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [done, checked, crossed, crossed2, toggleCross, check, next, nav, backTo, item, fb])

  if (!items.length) return <EmptyDrill title={title} backTo={backTo} />
  if (done) return <Summary results={results} title={title} strategy={strategy} backTo={backTo} timeUp={timeUp ? items.length - results.length : 0} />

  const passage = item.passage
  const isOddPart = !!passage?.parts
  const r = results[results.length - 1]

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={() => back()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{title}</div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / items.length) * 100}%` }} /></div>
        </div>
        {headerExtra}
        <span className="text-sm font-bold tabular-nums">
          {seconds ? <span className={left <= 60 ? 'text-orange-700' : ''}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} · </span> : null}
          {liveScore ? <span className="mr-1 rounded-full bg-fg px-2 py-0.5 text-bg">{running >= 0 ? '+' : ''}{round2(running)}</span> : null}
          {i + 1}/{items.length}
        </span>
      </div>

      <div className={`mt-6 grid flex-1 gap-6 ${passage || item.audio || item.chart ? 'md:grid-cols-2' : ''}`}>
        {item.chart && <div className="rounded-3xl border border-line bg-card p-5"><ChartView chart={item.chart} /></div>}
        {item.audio && (
          <AudioPanel key={item.audio.src} item={item} checked={checked}
            siblings={item.set ? items.filter((x) => x.set === item.set) : [item]}
            current={item.set ? items.filter((x) => x.set === item.set).findIndex((x) => x.id === item.id) : 0} />
        )}
        {passage && (
          <div className="max-h-[42dvh] overflow-y-auto rounded-3xl border border-line bg-card p-5 md:max-h-[70vh]">
            {passage.title && <div className="eyebrow mb-3">{passage.title}</div>}
            {passage.text && <PassageText text={passage.text} current={item.gap} filled={Object.fromEntries(results.filter((x) => x.item.set && x.item.set === item.set && x.item.gap).map((x) => [x.item.gap!, { word: x.item.options[x.item.answer], ok: x.correct }]))} />}
            {passage.parts && (
              <p className="leading-relaxed">
                {passage.parts.map((p, k) => (
                  <span key={k} className={`${checked && k === item.answer ? 'bg-orange-100 text-ink' : ''} ${crossed.has(k) ? 'text-muted line-through decoration-orange-700' : ''}`}>
                    <b className="mr-1 text-accent">({LETTERS[k]})</b>{p}{' '}
                  </span>
                ))}
              </p>
            )}
            {item.grid && <GridScratch key={item.set ?? item.id} grid={item.grid} />}
          </div>
        )}

        <div className="flex flex-col">
          <div className={`font-semibold leading-snug ${passage ? 'text-lg' : 'text-xl md:text-2xl'}`}>{renderStem(item.stem)}</div>
          {item.pair && <div className="mt-4 text-xs font-bold uppercase tracking-wider text-muted">Synonym (A–D)</div>}
          <div className="mt-5 flex flex-col gap-2.5">
            {item.options.map((o, k) => {
              const isX = crossed.has(k)
              let tone = 'border-line bg-card'
              if (checked) {
                if (k === item.answer) tone = 'border-matcha bg-matcha text-ink'
                else if (k === choice) tone = 'border-orange-700 bg-orange-100 text-ink'
                else tone = 'border-line opacity-60'
              } else if (choice === k) tone = 'border-orange bg-orange text-ink'
              return (
                <div key={k} className={`flex items-stretch overflow-hidden rounded-2xl border-2 transition-colors ${tone}`}>
                  <button disabled={checked || isX} onClick={() => setChoice(k)} className="flex min-h-14 flex-1 items-center gap-3 px-4 py-2 text-left font-semibold">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">{LETTERS[k]}</span>
                    <span className={isX ? 'text-muted line-through decoration-2 decoration-orange-700' : ''}>{isOddPart ? `Part ${LETTERS[k]}` : o}</span>
                  </button>
                  {strategy && !checked && (
                    <button onClick={() => toggleCross(k)} title="Cross out (Shift + number)" aria-label={`Cross out ${LETTERS[k]}`}
                      className={`w-12 shrink-0 border-l border-line text-lg font-bold ${isX ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>✕</button>
                  )}
                </div>
              )
            })}
          </div>
          {item.pair && (
            <>
              <div className="mt-5 text-xs font-bold uppercase tracking-wider text-muted">Antonym (E–H)</div>
              <div className="mt-2 flex flex-col gap-2.5">
                {item.pair.options.map((o, k) => {
                  const isX = crossed2.has(k)
                  let tone = 'border-line bg-card'
                  if (checked) {
                    if (k === item.pair!.answer) tone = 'border-matcha bg-matcha text-ink'
                    else if (k === choice2) tone = 'border-orange-700 bg-orange-100 text-ink'
                    else tone = 'border-line opacity-60'
                  } else if (choice2 === k) tone = 'border-orange bg-orange text-ink'
                  return (
                    <div key={k} className={`flex items-stretch overflow-hidden rounded-2xl border-2 transition-colors ${tone}`}>
                      <button disabled={checked || isX} onClick={() => setChoice2(k)} className="flex min-h-14 flex-1 items-center gap-3 px-4 py-2 text-left font-semibold">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">{LETTERS2[k]}</span>
                        <span className={isX ? 'text-muted line-through decoration-2 decoration-orange-700' : ''}>{o}</span>
                      </button>
                      {strategy && !checked && (
                        <button onClick={() => toggleCross(k, true)} title="Cross out (Shift + 5–8)" aria-label={`Cross out ${LETTERS2[k]}`}
                          className={`w-12 shrink-0 border-l border-line text-lg font-bold ${isX ? 'bg-fg text-bg' : 'text-muted hover:text-fg'}`}>✕</button>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}

          {!checked ? (
            <div className="safe-bottom mt-5 flex flex-wrap items-center gap-3">
              <button className="btn btn-primary !px-8" disabled={choice == null || (!!item.pair && choice2 == null)} onClick={() => void check()}>Check <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
              <button className="btn btn-ghost" onClick={() => void check(true)}>Skip <span className="kbd hidden md:inline">S</span></button>
              {strategy && (item.pair ? <PairHint a={crossed.size} b={crossed2.size} /> : <StrategyHint crossed={crossed.size} chosen={choice != null} />)}
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={() => setFb(true)} className={`rounded-2xl px-4 py-2.5 text-left font-bold ${r.correct ? 'bg-matcha-100 text-ink' : r.choice == null ? 'border border-line' : 'bg-orange-100 text-ink'}`}>
                {r.correct ? 'Correct ✓' : `Answer: ${LETTERS[item.answer]}${item.pair ? ` + ${LETTERS2[item.pair.answer]}` : ''}`} <span className="font-semibold underline">· explanation</span>
              </button>
              <button className="btn btn-dark !px-8" onClick={next}>Next → <span className="kbd hidden border-bg/30 text-bg md:inline">Enter</span></button>
            </div>
          )}
          {checked && fb && (
            <FeedbackModal tone={r.correct ? 'ok' : r.choice == null ? 'skip' : 'no'} onNext={next} onClose={() => setFb(false)}
              title={r.correct ? 'Correct ✓' : r.choice == null ? 'Skipped' : 'Growth point'}>
              <div className="flex flex-col gap-4">
                <div className="rounded-2xl bg-card p-4 text-fg">
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">Correct answer</div>
                  <div className="h-title mt-1 text-2xl">
                    <span className="mr-2 text-accent">{LETTERS[item.answer]}</span>{item.passage?.parts ? `Part ${LETTERS[item.answer]}` : item.options[item.answer]}
                    {item.pair && <><span className="mx-2 text-muted">+</span><span className="mr-2 text-accent">{LETTERS2[item.pair.answer]}</span>{item.pair.options[item.pair.answer]}</>}
                  </div>
                  {!r.correct && r.choice != null && <div className="mt-1 text-sm font-semibold text-muted">Your answer: <s className="decoration-orange-700 decoration-2">{LETTERS[r.choice]} {item.passage?.parts ? '' : item.options[r.choice]}</s></div>}
                </div>
                <TrapNote item={item} chosen={r.choice} />
                <Explain text={item.explain} />
                {strategy && <div className="rounded-2xl bg-matcha-100 p-3 text-ink"><StrategyFeedback r={r} /></div>}
              </div>
            </FeedbackModal>
          )}
          <p className="mt-auto hidden pt-6 text-xs text-muted md:block">1–4 / A–D — choose · Shift+1–4 — cross out · Enter — check / next · S — skip · Esc — exit</p>
        </div>
      </div>
    </div>
  )
}

/** **word** → bold underlined (for “closest in meaning”). */
function bold(text: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((t, k) => (k % 2 ? <b key={k} className="underline decoration-orange decoration-2 underline-offset-4">{t}</b> : t))
}

function renderLine(line: string) {
  const parts = line.split(/_{3,}/)
  return parts.map((p, k) => (
    <span key={k}>{bold(p)}{k < parts.length - 1 && <span className="mx-1 inline-block min-w-16 border-b-2 border-fg align-baseline">&nbsp;</span>}</span>
  ))
}

export function renderStem(stem: string) {
  const lines = stem.split('\n')
  if (lines.length === 1) return <p>{renderLine(stem)}</p>
  return <div className="flex flex-col gap-1.5">{lines.map((l, k) => <p key={k} className={k ? 'rounded-xl border border-line bg-card px-3 py-2 text-base' : ''}>{renderLine(l)}</p>)}</div>
}

function PairHint({ a, b }: { a: number; b: number }) {
  const ev = round2(expectedValuePair(a, b))
  return <span className={`text-xs font-bold ${ev < 0 ? 'text-orange-700' : ''}`} lang="uk">Синонім + антонім: очікуваний бал {ev > 0 ? '+' : ''}{ev}. {ev < 0 ? 'Вигідніше пропустити.' : 'Можна відповідати.'}</span>
}

/** Text with numbered gaps “(3) ___”: current gap highlighted, solved gaps filled in. */
export function PassageText({ text, current, filled }: { text: string; current?: number; filled: Record<number, { word: string; ok: boolean }> }) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [current])
  return (
    <div className="flex flex-col gap-3 leading-relaxed">
      {text.split('\n').filter((p) => p.trim()).map((para, pi) => (
        <p key={pi}>
          {para.split(/(\(\d+\) ___)/g).map((chunk, k) => {
            const m = /^\((\d+)\) ___$/.exec(chunk)
            if (!m) return <span key={k}>{chunk}</span>
            const n = Number(m[1])
            const f = filled[n]
            if (n === current) return <span key={k} ref={ref} className="rounded-md bg-orange px-1.5 py-0.5 font-bold text-ink">({n}) ____</span>
            if (f) return <span key={k} className={`rounded-md px-1 font-bold ${f.ok ? 'bg-matcha-100 text-ink' : 'bg-orange-100 text-ink'}`}>{f.word}</span>
            return <span key={k} className="font-bold text-muted">({n}) ____</span>
          })}
        </p>
      ))}
    </div>
  )
}

function StrategyHint({ crossed, chosen }: { crossed: number; chosen: boolean }) {
  if (crossed === 0) return chosen
    ? <span className="text-xs font-bold text-orange-700" lang="uk">Стоп: ти нічого не викреслила. Спершу ✕ те, що точно ні — інакше це вгадування</span>
    : <span className="text-xs text-muted" lang="uk">Почни з ✕: викресли те, що точно ні</span>
  if (crossed === 1) return <span className="text-xs font-semibold" lang="uk">Викреслено 1. Подумай: чи якась із трьох справді здається правильнішою? Якщо ні — можна пропустити</span>
  if (crossed === 2) return <span className="text-xs font-bold" lang="uk">Викреслено 2 — шанси 50/50. Сміливо обирай!</span>
  return <span className="text-xs font-black text-[#5b6b12] dark:text-matcha" lang="uk">Викреслено 3 — лишилась одна. Це твоя відповідь, жодних вагань! 💪</span>
}

function StrategyFeedback({ r }: { r: Result }) {
  if (r.choice == null) {
    return r.eliminated >= 2
      ? <p className="text-sm" lang="uk">Ти викреслила {r.eliminated}, але пропустила. З двох чи одного варіанта вже можна було сміливо обирати.</p>
      : r.eliminated === 1
        ? <p className="text-sm" lang="uk">Викреслила одну й пропустила — нормальне рішення, якщо жодна з трьох не здавалась правильнішою.</p>
        : <p className="text-sm" lang="uk">Пропуск без викреслених варіантів — саме за правилом. 0 балів, без ризику.</p>
  }
  if (r.eliminated === 0) return <p className="text-sm font-semibold text-orange-700" lang="uk">Відповідь без викреслювання — це вгадування, а помилка коштує ⅓ бала. Спершу ✕ хоча б один варіант.</p>
  return <p className="text-sm" lang="uk">Викреслено {r.eliminated} → рішення за стратегією{r.correct ? '' : ', навіть якщо цього разу не пощастило'}.</p>
}

function Summary({ results, title, strategy, backTo, timeUp = 0 }: { results: Result[]; title: string; strategy: boolean; backTo: string; timeUp?: number }) {
  const c = results.filter((r) => r.correct).length
  const s = results.filter((r) => r.choice == null).length
  const w = results.length - c - s
  const blind = results.filter((r) => r.choice != null && r.eliminated === 0).length
  const score = c - w / 3
  const misses = results.filter((r) => !r.correct)
  const perfect = c === results.length
  return (
    <div className="pop mx-auto max-w-2xl py-6">
      <div className="eyebrow">{title}</div>
      {timeUp > 0 && <p className="mt-2 font-semibold">Time’s up — {timeUp} question{timeUp > 1 ? 's' : ''} left unanswered. <Ua>Правило 90 секунд: застрягла — позначила й далі.</Ua></p>}
      <div className="mt-3 flex items-end gap-4">
        <div className="h-display text-8xl tabular-nums">{round2(score)}</div>
        <div className="pb-3 font-bold">points<br /><span className="text-sm text-muted">of {results.length} · SCIO scoring</span></div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-matcha p-4 text-ink"><div className="h-display text-4xl">{c}</div><div className="text-xs font-bold uppercase">correct</div></div>
        <div className="rounded-3xl bg-orange-100 p-4 text-ink"><div className="h-display text-4xl">{w}</div><div className="text-xs font-bold uppercase">growth points</div></div>
        <div className="rounded-3xl border border-line p-4"><div className="h-display text-4xl">{s}</div><div className="text-xs font-bold uppercase">skipped</div></div>
      </div>
      {perfect && <div className="mt-4 rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">{c}/{c} — clean sweep ✓</div>}
      {strategy && results.length > 0 && (
        <p className="mt-4 text-sm" lang="uk">
          Якби ти відповідала на все навмання — в середньому <b>0</b>. Якби пропускала все — <b>0</b>. Твій результат: <b>{round2(score)}</b>.
        </p>
      )}
      {strategy && (
        <p className="mt-2 text-sm font-semibold">
          {blind === 0 ? <>No blind guesses — exactly the rule ✓</> : <>Blind guesses: {blind}. <Ua>На тесті це в середньому 0 балів, але з ризиком.</Ua></>}
        </p>
      )}
      {misses.length > 0 && (
        <div className="mt-6 rounded-3xl border border-line p-4">
          <div className="eyebrow mb-2">Growth points</div>
          <ul className="space-y-3 text-sm">
            {misses.map((m) => (
              <li key={m.item.id}>
                <div className="font-semibold">{m.item.passage?.title ? `${m.item.passage.title}: ` : ''}{m.item.passage?.parts ? `Part ${LETTERS[m.item.answer]}` : m.item.gap ? `gap (${m.item.gap}) → ${m.item.options[m.item.answer]}` : m.item.stem.replace(/\*\*/g, '').replace(/_{3,}/, `[${m.item.options[m.item.answer]}]`) + (m.item.stem.includes('___') ? '' : ` → ${m.item.options[m.item.answer]}`)}</div>
                <div className="text-muted" lang="uk">{m.item.explain}</div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted" lang="uk">Ці завдання автоматично потраплять у «Growth points» для повторення.</p>
        </div>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
        <div className="w-full max-w-md"><NextUp /></div>
        <Link to={backTo} className="btn btn-dark">Done</Link>
        <Link to="/" className="btn btn-ghost">Today</Link>
      </div>
    </div>
  )
}

function EmptyDrill({ title, backTo }: { title: string; backTo: string }) {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="h-display text-5xl">All clear<span className="text-orange">.</span></div>
      <p className="mt-3 font-semibold">{title}: nothing here right now.</p>
      <Link to={backTo} className="btn btn-primary mt-8">Back</Link>
    </div>
  )
}
