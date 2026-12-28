import { createContext, useContext, useMemo, useState } from 'react'
import { useSingleOpen } from '../../ui/singleOpen'
import { insights, weakest, type Area, type Insight } from '../../lib/insights'
import { addDays } from '../../lib/dates'
import { latestByItem } from '../../lib/practice'
import { HelpFlags } from './SnapshotUI'
import { MistakeRow } from './Accuracy'
import ItemReview from './ItemReview'
import type { Snapshot } from './snapshot'
import type { StudentData } from './useStudentData'
import type { ItemAttempt } from '../../lib/types'
import { readTag, withTag } from '../../lib/info'
import { saveSettingsAsTeacher } from '../../lib/repo'
import { fmtUa } from '../../lib/dates'

/** The student page's reload: a lesson mark saved anywhere on the page refreshes its data. */
export const ReloadStudent = createContext<(() => void) | undefined>(undefined)

/** “Worked on in a lesson”: the teacher's mark on a line of the analysis (id of the insight, day). */
interface LessonMark { id: string; d: string }

/* “What to help with”: first the one weakest thing, then the plan (behind / unfinished / idle),
   then what her answers show — each line opens with examples. Area tabs show only their own lines. */

export const AREA_UA: Record<Area, string> = { words: 'Words', wf: 'Word formation', listening: 'Listening', reading: 'Reading', gap: 'GAP', grammar: 'Grammar', strategy: 'Стратегія', theory: 'Секретики' }
const LEVEL_CLS = { 3: 'bg-orange text-ink', 2: 'border-2 border-orange', 1: 'border border-line' } as const

export function useInsights(data: StudentData, today: string, days = 28) {
  return useMemo(() => insights({ attempts: data.attempts, logs: data.logs, progress: data.progress, marks: data.marks, custom: data.custom }, addDays(today, -days + 1)), [data, today, days])
}

/* A line the teacher marked “worked on in a lesson” leaves the list. It comes back by itself, marked “again after the lesson”,
   when her answers AFTER that day show the same problem (the analysis is run again only on what came after). */
function useLessonMarks(data: StudentData, all: Insight[]) {
  const marks = useMemo(() => new Map(readTag<LessonMark>(data.settings, 'help:').map((m) => [m.id, m.d])), [data.settings])
  const after = useMemo(() => {
    const out = new Map<string, Insight[]>()
    for (const d of new Set(marks.values())) {
      // only what came after the lesson; “I know it” marks stay (a word forgotten later still counts)
      out.set(d, insights({ attempts: data.attempts.filter((a) => a.day > d), logs: data.logs.filter((l) => l.action === 'know' || l.day > d), progress: data.progress, marks: data.marks.filter((m) => (m.updated_at ?? '').slice(0, 10) > d), custom: data.custom }, undefined, d))
    }
    return out
  }, [marks, data])
  const active: Array<Insight & { again?: string }> = []
  const done: Array<Insight & { d: string }> = []
  for (const x of all) {
    const d = marks.get(x.id)
    if (!d) { active.push(x); continue }
    const again = after.get(d)?.find((y) => y.id === x.id)
    if (again) active.push({ ...again, again: d })
    else done.push({ ...x, d })
  }
  return { active, done, marks }
}

export default function HelpCard({ data, s, today, areas, plan = true, onSaved: onSaved0 }: { data: StudentData; s: Snapshot; today: string; areas?: Area[]; plan?: boolean; onSaved?: () => void }) {
  const ctxReload = useContext(ReloadStudent)
  const onSaved = onSaved0 ?? ctxReload
  const everything = useInsights(data, today)
  const all = areas ? everything.filter((x) => areas.includes(x.area)) : everything
  const { active: list, done, marks } = useLessonMarks(data, all)
  const top = weakest(list)
  const [busy, setBusy] = useState(false)
  const [all3, setAll3] = useState(false) // the list is long: the first 6 (most important first), the rest on demand
  // marks are kept only for lines the analysis still shows (old ones drop out by themselves)
  const save = async (id: string, on: boolean) => {
    setBusy(true)
    try {
      const keep = new Set(everything.map((x) => x.id))
      const next = [...marks.entries()].filter(([k]) => k !== id && keep.has(k)).map(([k, d]) => ({ id: k, d }))
      if (on) next.push({ id, d: today })
      await saveSettingsAsTeacher(withTag(data.settings, 'help:', next))
      onSaved?.()
    } finally { setBusy(false) }
  }
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted">З чим допомогти</div>
      {top && <div className="mt-1.5 rounded-2xl bg-fg px-4 py-3 text-bg"><div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Найслабше зараз</div><div className="font-bold">{top}</div></div>}
      {plan && <div className="mt-3"><HelpFlags s={s} links /></div>}
      {list.length > 0 ? (
        <>
          <ul className="mt-3 flex flex-col gap-1.5">{(all3 ? list : list.slice(0, 6)).map((x) => <InsightRow key={x.id} x={x} data={data} onDone={onSaved ? () => void save(x.id, true) : undefined} busy={busy} />)}</ul>
          {list.length > 6 && <button onClick={() => setAll3(!all3)} className="mt-1.5 text-xs font-bold underline">{all3 ? 'Згорнути' : `Показати ще ${list.length - 6}`}</button>}
        </>
      ) : <p className="mt-3 text-sm text-muted">{done.length ? 'Усе з аналізу опрацьовано на уроках ✓ Нові помилки з’являться тут самі.' : `За останні 4 тижні особливих труднощів у відповідях не видно${areas ? ' в цій сфері' : ''}.`}</p>}
      {done.length > 0 && (
        <details className="mt-2 rounded-2xl border border-line px-3 py-2 text-sm">
          <summary className="cursor-pointer text-xs font-bold text-muted">✓ Опрацьовано на уроці · {done.length}</summary>
          <ul className="mt-1.5 flex flex-col gap-1">
            {done.map((x) => (
              <li key={x.id} className="flex items-baseline justify-between gap-2 text-xs">
                <span><span className="font-bold">{AREA_UA[x.area]}:</span> {x.title} <span className="text-muted">· {fmtUa(x.d)}</span></span>
                {onSaved && <button disabled={busy} onClick={() => void save(x.id, false)} className="shrink-0 font-bold underline">повернути</button>}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11px] text-muted">Повернеться саме, якщо після заняття знову будуть такі помилки.</p>
        </details>
      )}
      <p className="mt-2 text-[11px] text-muted">Аналіз за останні 4 тижні. Яскраво-помаранчеве — головне, з рамкою — варто розібрати на уроці, сіре — стежити. Розібрали — натисніть «✓ Опрацювали на уроці»: рядок сховається, а якщо помилки повторяться після заняття — повернеться з позначкою ↻.</p>
    </div>
  )
}

function InsightRow({ x, data, onDone, busy }: { x: Insight & { again?: string }; data: StudentData; onDone?: () => void; busy?: boolean }) {
  const [open, setOpen, box] = useSingleOpen(false)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const last = useMemo(() => latestByItem(data.attempts), [data.attempts])
  return (
    <li ref={box} className="rounded-2xl border border-line">
      <button onClick={() => setOpen(!open)} className="flex w-full items-start gap-2 px-3 py-2 text-left">
        <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${LEVEL_CLS[x.level]}`}>{AREA_UA[x.area]}</span>
        <span className="min-w-0 flex-1 text-sm font-bold">{x.title}{x.again && <span className="ml-1.5 rounded-full bg-orange px-1.5 py-0.5 text-[10px] font-black text-ink">↻ знову після заняття {fmtUa(x.again)}</span>}</span>
        <span className="shrink-0 text-muted">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="border-t border-line px-3 pb-2 pt-2 text-sm">
          <p className="text-muted">{x.hint}</p>
          {x.lines?.length ? <p className="mt-1.5 text-xs font-semibold">{x.lines.join(' · ')}</p> : null}
          {x.attempts?.length ? <ul className="mt-1 divide-y divide-line">{x.attempts.map((a) => <MistakeRow key={a.id} x={a} fixed={!!last.get(a.item_id)?.correct} onOpen={() => setReview(a)} />)}</ul> : null}
          {onDone && <button disabled={busy} onClick={onDone} className="mt-2 rounded-full bg-matcha px-3 py-1 text-xs font-black text-ink">{busy ? '…' : '✓ Опрацювали на уроці'}</button>}
        </div>
      )}
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </li>
  )
}
