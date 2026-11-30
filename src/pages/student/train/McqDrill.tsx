import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { saveAttempt } from '../../../lib/repo'
import { LETTERS, type McqItem } from '../../../lib/items'
import { expectedValue, round2 } from '../../../lib/scoring'
import type { AttemptContext } from '../../../lib/types'
import { Ua } from '../../../ui/kit'
import AudioPanel from './AudioPanel'

interface Result { item: McqItem; choice: number | null; eliminated: number; correct: boolean }

/**
 * Scio-style multiple-choice practice.
 * - cross out options (✕ / Shift+1–4) — trains the “crossed one out → answer” rule
 * - +1 / −⅓ / 0 scoring in the summary
 * - passage beside the question on wide screens
 */
export default function McqDrill({ items, title, context, strategy = true, backTo = '/train' }: {
  items: McqItem[]; title: string; context: AttemptContext; strategy?: boolean; backTo?: string
}) {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const [i, setI] = useState(0)
  const [choice, setChoice] = useState<number | null>(null)
  const [crossed, setCrossed] = useState<Set<number>>(new Set())
  const [checked, setChecked] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const t0 = useRef(Date.now())
  const item = items[i]
  const done = i >= items.length

  const reset = () => { setChoice(null); setCrossed(new Set()); setChecked(false); t0.current = Date.now() }

  const toggleCross = useCallback((k: number) => {
    if (checked) return
    setCrossed((c) => { const n = new Set(c); if (n.has(k)) n.delete(k); else n.add(k); return n })
    setChoice((ch) => (ch === k ? null : ch))
  }, [checked])

  const check = useCallback(async (skip = false) => {
    if (checked || !item) return
    const ch = skip ? null : choice
    if (!skip && ch == null) return
    const correct = ch === item.answer
    setChecked(true)
    setResults((r) => [...r, { item, choice: ch, eliminated: crossed.size, correct }])
    await saveAttempt(sid, { item_id: item.id, answer: ch == null ? '' : String(ch), correct, skipped: ch == null, eliminated: crossed.size, time_ms: Date.now() - t0.current, context })
  }, [checked, item, choice, crossed, sid, context])

  const next = useCallback(() => { setI((x) => x + 1); reset() }, [])

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (done) return
      const digit = '1234'.indexOf(e.key)
      const shiftDigit = '!@#$'.indexOf(e.key)
      const letter = 'abcd'.indexOf(e.key.toLowerCase())
      if (e.shiftKey && (shiftDigit >= 0 || digit >= 0)) { e.preventDefault(); toggleCross(shiftDigit >= 0 ? shiftDigit : digit); return }
      if (!checked && (digit >= 0 || (letter >= 0 && !e.metaKey && !e.ctrlKey))) {
        const k = digit >= 0 ? digit : letter
        if (!crossed.has(k)) setChoice(k)
        return
      }
      if (e.key === 'Enter') { e.preventDefault(); if (checked) next(); else void check() }
      if (e.key.toLowerCase() === 's' && !checked && e.key !== 'S') void check(true)
      if (e.key === 'Escape') nav(backTo)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [done, checked, crossed, toggleCross, check, next, nav, backTo])

  if (!items.length) return <EmptyDrill title={title} backTo={backTo} />
  if (done) return <Summary results={results} title={title} strategy={strategy} backTo={backTo} />

  const passage = item.passage
  const isOddPart = !!passage?.parts
  const r = results[results.length - 1]

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col">
      <div className="flex items-center gap-3">
        <button onClick={() => nav(backTo)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{title}</div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / items.length) * 100}%` }} /></div>
        </div>
        <span className="text-sm font-bold tabular-nums">{i + 1}/{items.length}</span>
      </div>

      <div className={`mt-6 grid flex-1 gap-6 ${passage || item.audio ? 'md:grid-cols-2' : ''}`}>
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
          </div>
        )}

        <div className="flex flex-col">
          <p className={`font-semibold leading-snug ${passage ? 'text-lg' : 'text-xl md:text-2xl'}`}>{renderStem(item.stem)}</p>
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

          {!checked ? (
            <div className="safe-bottom mt-5 flex flex-wrap items-center gap-3">
              <button className="btn btn-primary !px-8" disabled={choice == null} onClick={() => void check()}>Check <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
              <button className="btn btn-ghost" onClick={() => void check(true)}>Skip <span className="kbd hidden md:inline">S</span></button>
              {strategy && <StrategyHint crossed={crossed.size} chosen={choice != null} />}
            </div>
          ) : (
            <div className="pop mt-5 flex flex-col gap-3">
              <div className={`rounded-2xl p-4 ${r.correct ? 'bg-matcha-100 text-ink' : r.choice == null ? 'border border-line' : 'bg-orange-100 text-ink'}`}>
                <div className="font-bold">{r.correct ? 'Correct ✓' : r.choice == null ? `Skipped · answer: ${LETTERS[item.answer]}` : `Growth point · answer: ${LETTERS[item.answer]}`}</div>
                <p className="mt-1 text-sm" lang="uk">{item.explain}</p>
              </div>
              {strategy && <StrategyFeedback r={r} />}
              <button className="btn btn-dark self-start !px-8" onClick={next} autoFocus>Next → <span className="kbd hidden border-bg/30 text-bg md:inline">Enter</span></button>
            </div>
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

function renderStem(stem: string) {
  const parts = stem.split('___')
  return parts.map((p, k) => (
    <span key={k}>{bold(p)}{k < parts.length - 1 && <span className="mx-1 inline-block min-w-16 border-b-2 border-fg align-baseline">&nbsp;</span>}</span>
  ))
}

/** Text with numbered gaps “(3) ___”: current gap highlighted, solved gaps filled in. */
function PassageText({ text, current, filled }: { text: string; current?: number; filled: Record<number, { word: string; ok: boolean }> }) {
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
  if (!chosen) return <span className="text-xs text-muted" lang="uk">✕ — викресли варіанти, у яких упевнена, що вони неправильні</span>
  if (crossed === 0) return <span className="text-xs font-bold text-orange-700" lang="uk">Жодного не викреслено — за правилом краще пропустити</span>
  return <span className="text-xs font-bold" lang="uk">Викреслено {crossed} → відповідати вигідно (+{round2(expectedValue(crossed))})</span>
}

function StrategyFeedback({ r }: { r: Result }) {
  if (r.choice == null) {
    return r.eliminated > 0
      ? <p className="text-sm" lang="uk">Ти викреслила {r.eliminated}, але пропустила. За правилом можна було відповідати: в середньому +{round2(expectedValue(r.eliminated))}.</p>
      : <p className="text-sm" lang="uk">Пропуск без викреслених варіантів — саме за правилом. 0 балів, 0 ризику.</p>
  }
  if (r.eliminated === 0) return <p className="text-sm font-semibold text-orange-700" lang="uk">Сліпе вгадування: на тесті в середньому 0 балів і ризик −⅓. Спершу викресли хоча б один варіант.</p>
  return <p className="text-sm" lang="uk">Викреслено {r.eliminated} → правильний вибір за стратегією{r.correct ? '' : ', навіть якщо цього разу не пощастило'}.</p>
}

function Summary({ results, title, strategy, backTo }: { results: Result[]; title: string; strategy: boolean; backTo: string }) {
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
      <div className="mt-3 flex items-end gap-4">
        <div className="h-display text-8xl tabular-nums">{round2(score)}</div>
        <div className="pb-3 font-bold">points<br /><span className="text-sm text-muted">of {results.length} · Scio scoring</span></div>
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-matcha p-4 text-ink"><div className="h-display text-4xl">{c}</div><div className="text-xs font-bold uppercase">correct</div></div>
        <div className="rounded-3xl bg-orange-100 p-4 text-ink"><div className="h-display text-4xl">{w}</div><div className="text-xs font-bold uppercase">growth points</div></div>
        <div className="rounded-3xl border border-line p-4"><div className="h-display text-4xl">{s}</div><div className="text-xs font-bold uppercase">skipped</div></div>
      </div>
      {perfect && <div className="mt-4 rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">{c}/{c} — clean sweep ✓</div>}
      {strategy && (
        <p className="mt-4 text-sm font-semibold">
          {blind === 0 ? <>No blind guesses — exactly the rule ✓</> : <>Blind guesses: {blind}. <Ua>На тесті це в середньому 0 балів, але з ризиком.</Ua></>}
        </p>
      )}
      {misses.length > 0 && (
        <div className="mt-6 rounded-3xl border border-line p-4">
          <div className="eyebrow mb-2">Growth points</div>
          <ul className="space-y-3 text-sm">
            {misses.map((m) => (
              <li key={m.item.id}>
                <div className="font-semibold">{m.item.passage?.title ? `${m.item.passage.title}: ` : ''}{m.item.passage?.parts ? `Part ${LETTERS[m.item.answer]}` : m.item.gap ? `gap (${m.item.gap}) → ${m.item.options[m.item.answer]}` : m.item.stem.replace(/\*\*/g, '').replace('___', `[${m.item.options[m.item.answer]}]`) + (m.item.stem.includes('___') ? '' : ` → ${m.item.options[m.item.answer]}`)}</div>
                <div className="text-muted" lang="uk">{m.item.explain}</div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted" lang="uk">Ці завдання автоматично потраплять у «Growth points» для повторення.</p>
        </div>
      )}
      <div className="mt-8 flex flex-wrap gap-3">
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
