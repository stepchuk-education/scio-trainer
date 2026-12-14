import { useMemo, useState } from 'react'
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

/* “What to help with”: first the one weakest thing, then the plan (behind / unfinished / idle),
   then what her answers show — each line opens with examples. Area tabs show only their own lines. */

export const AREA_UA: Record<Area, string> = { words: 'Слова', wf: 'Словотвір', listening: 'Аудіювання', reading: 'Читання', gap: 'GAP', grammar: 'Граматика', strategy: 'Стратегія', theory: 'Секретики' }
const LEVEL_CLS = { 3: 'bg-orange text-ink', 2: 'border-2 border-orange', 1: 'border border-line' } as const

export function useInsights(data: StudentData, today: string, days = 28) {
  return useMemo(() => insights({ attempts: data.attempts, logs: data.logs, progress: data.progress, marks: data.marks, custom: data.custom }, addDays(today, -days + 1)), [data, today, days])
}

export default function HelpCard({ data, s, today, areas, plan = true }: { data: StudentData; s: Snapshot; today: string; areas?: Area[]; plan?: boolean }) {
  const all = useInsights(data, today)
  const list = areas ? all.filter((x) => areas.includes(x.area)) : all
  const top = weakest(list)
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted">З чим допомогти</div>
      {top && <div className="mt-1.5 rounded-2xl bg-fg px-4 py-3 text-bg"><div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Найслабше зараз</div><div className="font-bold">{top}</div></div>}
      {plan && <div className="mt-3"><HelpFlags s={s} links /></div>}
      {list.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-1.5">{list.map((x) => <InsightRow key={x.id} x={x} data={data} />)}</ul>
      ) : <p className="mt-3 text-sm text-muted">За останні 4 тижні особливих труднощів у відповідях не видно{areas ? ' в цій сфері' : ''}.</p>}
      <p className="mt-2 text-[11px] text-muted">Аналіз за останні 4 тижні. Яскраво-помаранчеве — головне, з рамкою — варто розібрати на уроці, сіре — стежити.</p>
    </div>
  )
}

function InsightRow({ x, data }: { x: Insight; data: StudentData }) {
  const [open, setOpen, box] = useSingleOpen(false)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const last = useMemo(() => latestByItem(data.attempts), [data.attempts])
  return (
    <li ref={box} className="rounded-2xl border border-line">
      <button onClick={() => setOpen(!open)} className="flex w-full items-start gap-2 px-3 py-2 text-left">
        <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${LEVEL_CLS[x.level]}`}>{AREA_UA[x.area]}</span>
        <span className="min-w-0 flex-1 text-sm font-bold">{x.title}</span>
        <span className="shrink-0 text-muted">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className="border-t border-line px-3 pb-2 pt-2 text-sm">
          <p className="text-muted">{x.hint}</p>
          {x.lines?.length ? <p className="mt-1.5 text-xs font-semibold">{x.lines.join(' · ')}</p> : null}
          {x.attempts?.length ? <ul className="mt-1 divide-y divide-line">{x.attempts.map((a) => <MistakeRow key={a.id} x={a} fixed={!!last.get(a.item_id)?.correct} onOpen={() => setReview(a)} />)}</ul> : null}
        </div>
      )}
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </li>
  )
}
