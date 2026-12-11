import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { saveAttempt } from '../../../lib/repo'
import { latestByItem } from '../../../lib/practice'
import { LETTERS, type McqItem } from '../../../lib/items'
import { sectionScore, round2 } from '../../../lib/scoring'
import { Explain, FeedbackModal } from '../../../ui/Explain'
import { Marker } from '../../../ui/Ink'
import { useBack } from '../../../ui/Back'
import AudioPanel from './AudioPanel'
import { NextUp } from '../../../ui/WeekTodo'
import { PassageText, renderStem } from './McqDrill'
import { ChartView, GridScratch } from './GapVisuals'
import type { AttemptContext } from '../../../lib/types'

/* One text or recording with all its questions on one page — as on the test:
   answer in any order, change answers, cross options out, come back tomorrow (answers are kept).
   “Check answers” grades what is answered. Skip either leaves the question for later, or — if she
   switches it on — shows the answer and explanation right away. “Try again” clears the mistakes
   so she can redo them with a fresh head, without seeing the key. */

const SKIP_KEY = 'scio.skipShowsAnswer'

/** Nudge to cross out more before answering (our strategy: the more crossed out, the safer). */
function crossHint(n: number, chosen: boolean): { text: string; tone: string } {
  if (n === 0) return chosen
    ? { text: 'Стоп: ти нічого не викреслила. Спершу ✕ те, що точно ні — інакше це вгадування', tone: 'font-bold text-accent' }
    : { text: 'Почни з ✕: викресли те, що точно ні', tone: 'text-muted' }
  if (n === 1) return { text: 'Викреслено 1. Подумай: чи якась із трьох справді здається правильнішою? Якщо ні — можна пропустити', tone: 'font-semibold' }
  if (n === 2) return { text: 'Викреслено 2 — шанси 50/50. Сміливо обирай!', tone: 'font-bold' }
  return { text: 'Викреслено 3 — лишилась одна. Це твоя відповідь, жодних вагань! 💪', tone: 'font-black text-[#5b6b12] dark:text-matcha' }
}

const STOP = new Set('the a an and or of to in on at for with from by is are was were be been it its that this these those he she they we you i his her their our your not no do does did have has had as but so than then there what which who when where how very more most some any can could will would should may might just also only about into over after before because if out up off all one two'.split(' '))
const words = (t: string) => (t.toLowerCase().match(/[a-z']{3,}/g) ?? []).filter((w) => !STOP.has(w))
const hasEnglish = (t: string) => (t.match(/[A-Za-z]{2,}/g) ?? []).length >= 3 || /«[^»]*[A-Za-z]/.test(t)

/** The sentence of the recording / text that proves the answer (best word overlap with the key and the explanation). */
function evidenceOf(item: McqItem): { quote: string; index: number; sentences: string[] } | null {
  const src = item.audio ? item.audio.transcript.map(([, l]) => l).join(' ') : item.passage?.text
  if (!src) return null
  const sentences = src.replace(/\(\d+\) ___/g, '___').replace(/([.!?])\s+/g, '$1\u0000').split('\u0000').filter((x) => x.trim())
  const key = new Set([...words(item.options[item.answer]), ...words(item.explain)])
  let best = -1, score = 0
  sentences.forEach((x, k) => { const sc = words(x).filter((w) => key.has(w)).length; if (sc > score) { score = sc; best = k } })
  return best >= 0 && score >= 2 ? { quote: sentences[best].trim(), index: best, sentences } : null
}

/** Short gist: English evidence (highlighted) + the Ukrainian point; gap texts show the missing word. */
function gistOf(item: McqItem): string {
  if (hasEnglish(item.explain)) return item.explain
  if (item.gap) return `==${item.options[item.answer]}== — ${item.explain}`
  const ev = evidenceOf(item)
  return ev ? `==${ev.quote}== — ${item.explain}` : `==${item.options[item.answer]}== — ${item.explain}`
}
const draftKey = (sid: string, set: string) => `scio.draft.${sid}.${set}`

interface Draft { answers: Record<string, number>; crossed: Record<string, number[]>; skipped: string[]; retry: string[]; tries?: number }
const emptyDraft = (): Draft => ({ answers: {}, crossed: {}, skipped: [], retry: [] })

function loadDraft(sid: string, set: string): Draft {
  try { return { ...emptyDraft(), ...JSON.parse(localStorage.getItem(draftKey(sid, set)) ?? '{}') } } catch { return emptyDraft() }
}

export default function SetDrill({ items, title, context = 'drill', backTo = '/train', headerExtra }: {
  items: McqItem[]; title: string; context?: AttemptContext; backTo?: string; headerExtra?: ReactNode
}) {
  const { profile } = useSession()
  const sid = profile!.id
  // Growth points: a fresh go at the questions — old answers are not shown as already checked
  const fresh = context === 'review'
  const set = (fresh ? 'review.' : '') + (items[0].set ?? items[0].id)
  const [since] = useState(() => new Date().toISOString())
  const back = useBack(backTo)
  const attempts = useAttempts(sid)
  const last = useMemo(() => latestByItem((attempts ?? []).filter((a) => !fresh || a.created_at >= since)), [attempts, fresh, since])
  const [draft, setDraft] = useState<Draft>(() => (fresh ? emptyDraft() : loadDraft(sid, set)))
  const [skipShows, setSkipShows] = useState(() => { try { return localStorage.getItem(SKIP_KEY) === '1' } catch { return false } })
  const [focus, setFocus] = useState(items[0].id)
  const [explainId, setExplainId] = useState<string | null>(null)
  const [t0] = useState(Date.now())

  useEffect(() => { try { localStorage.setItem(draftKey(sid, set), JSON.stringify(draft)) } catch { /* ignore */ } }, [draft, sid, set])
  useEffect(() => { try { localStorage.setItem(SKIP_KEY, skipShows ? '1' : '0') } catch { /* ignore */ } }, [skipShows])

  /** graded result shown for a question (its latest attempt), unless she chose to try it again */
  const graded = (id: string) => (draft.retry.includes(id) ? undefined : last.get(id))
  const results = items.map((i) => ({ i, g: graded(i.id) }))
  const gradedN = results.filter((r) => r.g).length
  const correctN = results.filter((r) => r.g?.correct).length
  const wrongN = results.filter((r) => r.g && !r.g.correct && !r.g.skipped).length
  const skippedN = results.filter((r) => r.g?.skipped).length
  const pending = items.filter((i) => !graded(i.id) && draft.answers[i.id] != null)
  const allGraded = gradedN === items.length

  const up = (f: (d: Draft) => Draft) => setDraft((d) => f({ ...d, answers: { ...d.answers }, crossed: { ...d.crossed }, skipped: [...d.skipped], retry: [...d.retry] }))
  const choose = (id: string, k: number) => up((d) => { d.answers[id] = k; d.skipped = d.skipped.filter((x) => x !== id); return d })
  const cross = (id: string, k: number) => up((d) => {
    const s = new Set(d.crossed[id] ?? [])
    if (s.has(k)) s.delete(k); else { s.add(k); if (d.answers[id] === k) delete d.answers[id] }
    d.crossed[id] = [...s]
    return d
  })

  const record = async (item: McqItem, choice: number | null) => {
    await saveAttempt(sid, {
      item_id: item.id, answer: choice == null ? '' : String(choice), correct: choice === item.answer, skipped: choice == null,
      eliminated: (draft.crossed[item.id] ?? []).length, time_ms: Date.now() - t0, context,
    })
  }

  const skip = async (item: McqItem) => {
    if (skipShows) {
      await record(item, null) // counts as skipped: shows the key and the explanation now
      up((d) => { delete d.answers[item.id]; d.retry = d.retry.filter((x) => x !== item.id); d.skipped = d.skipped.filter((x) => x !== item.id); return d })
    } else {
      up((d) => { delete d.answers[item.id]; if (!d.skipped.includes(item.id)) d.skipped.push(item.id); return d })
    }
  }

  const checkAll = async () => {
    for (const item of pending) await record(item, draft.answers[item.id])
    const ids = new Set(pending.map((i) => i.id))
    up((d) => { d.retry = d.retry.filter((x) => !ids.has(x)); for (const id of ids) delete d.answers[id]; return d })
  }

  /** start the whole text again: every question, right or wrong, becomes empty */
  const MAX_TRIES = 3
  const triesLeft = MAX_TRIES - (draft.tries ?? 0)
  const tryAgain = () => setDraft((d) => ({ answers: {}, crossed: {}, skipped: [], retry: items.map((i) => i.id), tries: (d.tries ?? 0) + 1 }))

  const first = items[0]
  const score = round2(sectionScore({ correct: correctN, wrong: wrongN, skipped: skippedN }))
  const filled = Object.fromEntries(results.filter((r) => r.g && r.i.gap).map((r) => [r.i.gap!, { word: r.i.options[r.i.answer], ok: !!r.g!.correct }]))
  const focusItem = items.find((i) => i.id === focus) ?? first

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 pb-28">
      <div className="top-bar flex items-center gap-3">
        <button onClick={back} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{title}</div><div className="text-xs text-muted">{items.length} questions · {gradedN} checked</div></div>
        {headerExtra}
      </div>

      {/* her choice: what Skip does */}
      <label className="flex cursor-pointer items-start gap-3 self-start rounded-2xl border border-line px-4 py-2.5">
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#FA841A]" checked={skipShows} onChange={(e) => setSkipShows(e.target.checked)} />
        <span className="text-sm">
          <b>Skip shows the answer</b>
          <span className="block text-xs text-muted" lang="uk">{skipShows ? 'Увімкнено: Skip одразу покаже правильну відповідь і пояснення.' : 'Вимкнено: Skip лише відкладає питання — повернешся до нього пізніше (як на тесті).'}</span>
        </span>
      </label>

      <div className={`grid gap-6 ${first.passage || first.audio || first.chart || first.grid ? 'md:grid-cols-2' : ''}`}>
        {(first.passage || first.audio || first.chart || first.grid) && (
          <div className="md:sticky md:top-4 md:max-h-[calc(100dvh-2rem)] md:self-start md:overflow-y-auto">
            {first.audio && <AudioPanel key={first.audio.src} item={first} siblings={[first]} current={0} checked={allGraded} />}
            {first.chart && <div className="rounded-3xl border border-line bg-card p-5"><ChartView chart={first.chart} /></div>}
            {first.grid && <GridScratch grid={first.grid} />}
            {first.passage && (
              <div className="rounded-3xl border border-line bg-card p-5">
                {first.passage.title && <div className="eyebrow mb-3">{first.passage.title}</div>}
                {first.passage.text && <PassageText text={first.passage.text} current={focusItem.gap} filled={filled} />}
              </div>
            )}
          </div>
        )}

        <ol className="flex flex-col gap-4">
          {items.map((item, n) => {
            const g = graded(item.id)
            const choice = draft.answers[item.id]
            const crossed = new Set(draft.crossed[item.id] ?? [])
            const isSkipped = !g && draft.skipped.includes(item.id)
            const border = g ? (g.correct ? 'border-matcha' : 'border-orange') : item.id === focus ? 'border-fg/40' : 'border-line'
            return (
              <li key={item.id} data-q={n + 1} onFocus={() => setFocus(item.id)} onClick={() => setFocus(item.id)} className={`rounded-3xl border-2 bg-card p-4 ${border}`}>
                <div className="mb-2 flex items-start justify-between gap-3">
                  <div className="font-semibold leading-snug"><span className="mr-2 font-black text-muted">{n + 1}.</span>{item.gap ? `Gap (${item.gap})` : renderStem(item.stem)}</div>
                  {g && <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-black ${g.correct ? 'bg-matcha text-ink' : 'bg-orange text-ink'}`}>{g.correct ? '✓ correct' : g.skipped ? 'skipped' : 'mistake'}</span>}
                  {isSkipped && <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-muted">later</span>}
                </div>
                <div className="flex flex-col gap-1.5">
                  {item.options.map((o, k) => {
                    const mine = g ? (g.skipped ? false : Number(g.answer) === k) : choice === k
                    const right = !!g && k === item.answer
                    const x = !g && crossed.has(k)
                    return (
                      <div key={k} className="flex items-stretch gap-1.5">
                        <button disabled={!!g || x} onClick={() => choose(item.id, k)}
                          className={`flex flex-1 items-start gap-2.5 rounded-2xl border-2 px-3 py-2 text-left text-sm transition ${right ? 'border-matcha bg-matcha/15' : mine && g ? 'border-orange' : mine ? 'border-orange bg-orange/10' : 'border-line hover:border-fg/40'} ${x ? 'opacity-50' : ''}`}>
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-black ${right ? 'bg-matcha text-ink' : mine ? 'bg-orange text-ink' : 'border border-line'}`}>{LETTERS[k]}</span>
                          <span className={`pt-0.5 ${x || (mine && g && !right) ? 'line-through decoration-orange decoration-2' : ''}`}>{item.passage?.parts ? `Part ${LETTERS[k]}` : o}</span>
                        </button>
                        {!g && <button onClick={() => cross(item.id, k)} aria-label={`Cross out ${LETTERS[k]}`} title="Cross out"
                          className={`grid w-9 shrink-0 place-items-center rounded-xl border text-sm font-black ${x ? 'border-orange bg-orange text-ink' : 'border-line text-muted'}`}>✕</button>}
                      </div>
                    )
                  })}
                </div>
                {!g && (
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    {(() => { const h = crossHint(crossed.size, choice != null); return <span className={h.tone} lang="uk">{h.text}</span> })()}
                    <button onClick={() => void skip(item)} className="rounded-full border border-line px-3 py-1 font-bold">Skip</button>
                  </div>
                )}
                {g && !g.correct && (
                  <div className="mt-3 rounded-2xl bg-[#fffdf7] p-3 text-sm text-ink [&_b]:!text-orange-700">
                    <Explain text={gistOf(item)} lead={false} />
                    <button onClick={() => setExplainId(item.id)} className="mt-2 rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">Show explanation</button>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      {allGraded && <div className="mx-auto w-full max-w-md"><NextUp /></div>}

      {explainId && (() => {
        const item = items.find((i) => i.id === explainId)!
        const g = last.get(item.id)
        return <FullExplanation item={item} chosen={g && !g.skipped ? Number(g.answer) : null} crossed={g?.eliminated ?? 0} onClose={() => setExplainId(null)} />
      })()}

      {/* bottom bar: check / results / try again */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur md:left-56">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="text-sm font-semibold">
            {gradedN > 0 ? <><b className="text-[#5b6b12] dark:text-matcha">{correctN} ✓</b> · <b className="text-accent">{wrongN} ✗</b> · {skippedN} skipped{allGraded && <> · SCIO score <b>{score > 0 ? '+' : ''}{score}</b></>}</> : <span className="text-muted">Answer in any order. Your answers are saved.</span>}
            {pending.length > 0 && <span className="ml-2 text-muted">· {pending.length} ready to check</span>}
          </div>
          <div className="flex gap-2">
            {gradedN > 0 && (triesLeft > 0
              ? <button className="btn btn-ghost !min-h-11" onClick={tryAgain} title={`${triesLeft} of ${MAX_TRIES} left`}>Try again{triesLeft < MAX_TRIES ? ` · ${triesLeft} left` : ''}</button>
              : <span className="self-center text-xs font-semibold text-muted" lang="uk">3 спроби використано — переглянь пояснення</span>)}
            <button className="btn btn-primary !min-h-11" disabled={pending.length === 0} onClick={() => void checkAll()}>Check answers{pending.length ? ` (${pending.length})` : ''}</button>
          </div>
        </div>
      </div>
    </div>
  )
}

/** The full explanation, like the single-question trainers: key vs her answer, where it is in the recording / text, why, strategy. */
function FullExplanation({ item, chosen, crossed, onClose }: { item: McqItem; chosen: number | null; crossed: number; onClose: () => void }) {
  const ev = evidenceOf(item)
  const ctx = ev ? ev.sentences.slice(Math.max(0, ev.index - 1), ev.index + 2) : []
  return (
    <FeedbackModal tone={chosen == null ? 'skip' : 'no'} title={chosen == null ? 'Skipped · explanation' : 'Growth point · explanation'} onNext={onClose} onClose={onClose} nextLabel="Got it">
      <div className="flex flex-col gap-4">
        <div className="text-base font-semibold">{item.gap ? `Gap (${item.gap})` : renderStem(item.stem)}</div>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-2xl border-2 border-matcha bg-matcha/15 p-3"><div className="text-[11px] font-bold uppercase text-muted">Correct</div><div className="font-bold">{LETTERS[item.answer]} · {item.passage?.parts ? `Part ${LETTERS[item.answer]}` : item.options[item.answer]}</div></div>
          <div className="rounded-2xl border-2 border-orange p-3"><div className="text-[11px] font-bold uppercase text-muted">Your answer</div><div className="font-bold">{chosen == null ? '— skipped' : <s className="decoration-orange decoration-2">{LETTERS[chosen]} · {item.passage?.parts ? `Part ${LETTERS[chosen]}` : item.options[chosen]}</s>}</div></div>
        </div>
        {ctx.length > 0 && (
          <div className="rounded-2xl border border-line p-3 text-sm leading-relaxed">
            <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">{item.audio ? 'In the recording' : 'In the text'}</div>
            {ctx.map((x, k) => <span key={k}>{x === ev!.quote ? <Marker>{x}</Marker> : x} </span>)}
          </div>
        )}
        <Explain text={item.explain} />
        {item.audio && <p className="text-sm" lang="uk">Ключ: правильна відповідь означає те саме, що в записі, але іншими словами. Варіант з тими самими словами — часто пастка.</p>}
        <p className="text-sm" lang="uk">{chosen == null
          ? (crossed >= 2 ? `Ти викреслила ${crossed}, але пропустила. З двох чи одного варіанта вже можна було сміливо обирати.` : crossed === 1 ? 'Викреслила одну й пропустила — нормальне рішення, якщо жодна з трьох не здавалась правильнішою.' : 'Пропуск без жодного викресленого — за правилом нормально (0 балів, а не −⅓).')
          : (crossed === 0 ? 'Відповідь без викреслювання — це вгадування. Наступного разу спершу ✕.' : `Викреслено ${crossed} — рішення за стратегією, просто цього разу не пощастило.`)}</p>
      </div>
    </FeedbackModal>
  )
}
