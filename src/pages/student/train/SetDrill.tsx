import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { saveAttempt } from '../../../lib/repo'
import { latestByItem } from '../../../lib/practice'
import { LETTERS, type McqItem } from '../../../lib/items'
import { sectionScore, round2 } from '../../../lib/scoring'
import { Explain } from '../../../ui/Explain'
import { useBack } from '../../../ui/Back'
import AudioPanel from './AudioPanel'
import { PassageText, renderStem } from './McqDrill'
import { ChartView, GridScratch } from './GapVisuals'
import type { AttemptContext } from '../../../lib/types'

/* One text or recording with all its questions on one page — as on the test:
   answer in any order, change answers, cross options out, come back tomorrow (answers are kept).
   “Check answers” grades what is answered. Skip either leaves the question for later, or — if she
   switches it on — shows the answer and explanation right away. “Try again” clears the mistakes
   so she can redo them with a fresh head, without seeing the key. */

const SKIP_KEY = 'scio.skipShowsAnswer'
const draftKey = (sid: string, set: string) => `scio.draft.${sid}.${set}`

interface Draft { answers: Record<string, number>; crossed: Record<string, number[]>; skipped: string[]; retry: string[] }
const emptyDraft = (): Draft => ({ answers: {}, crossed: {}, skipped: [], retry: [] })

function loadDraft(sid: string, set: string): Draft {
  try { return { ...emptyDraft(), ...JSON.parse(localStorage.getItem(draftKey(sid, set)) ?? '{}') } } catch { return emptyDraft() }
}

export default function SetDrill({ items, title, context = 'drill', backTo = '/train', headerExtra }: {
  items: McqItem[]; title: string; context?: AttemptContext; backTo?: string; headerExtra?: ReactNode
}) {
  const { profile } = useSession()
  const sid = profile!.id
  const set = items[0].set ?? items[0].id
  const back = useBack(backTo)
  const attempts = useAttempts(sid)
  const last = useMemo(() => latestByItem(attempts ?? []), [attempts])
  const [draft, setDraft] = useState<Draft>(() => loadDraft(sid, set))
  const [skipShows, setSkipShows] = useState(() => { try { return localStorage.getItem(SKIP_KEY) === '1' } catch { return false } })
  const [focus, setFocus] = useState(items[0].id)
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
  const mistakes = results.filter((r) => r.g && !r.g.correct).length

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

  const tryAgain = () => up((d) => {
    for (const r of results) if (r.g && !r.g.correct) { if (!d.retry.includes(r.i.id)) d.retry.push(r.i.id); delete d.answers[r.i.id]; d.crossed[r.i.id] = [] }
    d.skipped = []
    return d
  })

  const first = items[0]
  const score = round2(sectionScore({ correct: correctN, wrong: wrongN, skipped: skippedN }))
  const filled = Object.fromEntries(results.filter((r) => r.g && r.i.gap).map((r) => [r.i.gap!, { word: r.i.options[r.i.answer], ok: !!r.g!.correct }]))
  const focusItem = items.find((i) => i.id === focus) ?? first

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 pb-28">
      <div className="flex items-center gap-3">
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
                    <span className="text-muted" lang="uk">{crossed.size ? `Викреслено ${crossed.size}` : 'Викресли ✕ те, що точно ні'}</span>
                    <button onClick={() => void skip(item)} className="rounded-full border border-line px-3 py-1 font-bold">Skip</button>
                  </div>
                )}
                {g && !g.correct && <div className="mt-3 rounded-2xl bg-bg/60 p-3 text-sm"><Explain text={item.explain} lead={false} /></div>}
              </li>
            )
          })}
        </ol>
      </div>

      {/* bottom bar: check / results / try again */}
      <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur md:left-56">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="text-sm font-semibold">
            {gradedN > 0 ? <><b className="text-[#5b6b12] dark:text-matcha">{correctN} ✓</b> · <b className="text-accent">{wrongN} ✗</b> · {skippedN} skipped{allGraded && <> · SCIO score <b>{score > 0 ? '+' : ''}{score}</b></>}</> : <span className="text-muted">Answer in any order. Your answers are saved.</span>}
            {pending.length > 0 && <span className="ml-2 text-muted">· {pending.length} ready to check</span>}
          </div>
          <div className="flex gap-2">
            {mistakes > 0 && <button className="btn btn-ghost !min-h-11" onClick={tryAgain}>Try again ({mistakes})</button>}
            <button className="btn btn-primary !min-h-11" disabled={pending.length === 0} onClick={() => void checkAll()}>Check answers{pending.length ? ` (${pending.length})` : ''}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
