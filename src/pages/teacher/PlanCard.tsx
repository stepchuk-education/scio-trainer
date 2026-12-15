import { useMemo, useState } from 'react'
import { buildWeekTodo, rowFitsTests } from '../../lib/todo'
import { getWeeks } from '../../lib/program'
import { readInfo } from '../../lib/info'
import { planOf } from '../../lib/wordPlan'
import { perDayOf } from '../../lib/dailyWords'
import { fmtUa } from '../../lib/dates'
import { Row } from '../../ui/WeekTodo'
import { Card } from '../../ui/kit'
import type { StudentData } from './useStudentData'

/* The student's to-do, as she sees it — for any week of the programme.
   Every task opens the exercise itself (a recording, a text, a grammar set) in the teacher's account. */

export default function PlanCard({ data, today }: { data: StudentData; today: string }) {
  const weeks = getWeeks(data.settings.attempt2).filter((w) => w.phase === 1 && w.n >= 1 && w.n <= 8)
  const now = weeks.find((w) => today >= w.start && today <= w.end) ?? weeks.find((w) => w.start > today) ?? weeks[weeks.length - 1]
  const [n, setN] = useState(now?.n ?? 1)
  const marks = useMemo(() => new Map(data.marks.map((m) => [m.topic, m])), [data.marks])
  const tests = readInfo(data.settings)?.tests ?? 'both'
  const packs = planOf(data.settings).packs
  const progress = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const w = weeks.find((x) => x.n === n)
  const rows = useMemo(() => (w ? buildWeekTodo(w, { attempts: data.attempts, marks, today, packs, progress, perDay: perDayOf(data.settings), results: data.results }).filter((r) => rowFitsTests(r.key, tests)) : []), [w, data.attempts, marks, today, tests])
  const done = rows.filter((r) => r.done >= r.n).length
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="h-title text-xl">Програма · to-do учня</div>
        <div className="text-sm font-bold">{done}/{rows.length} закрито</div>
      </div>
      <div className="flex gap-1">
        {weeks.map((x) => {
          const rs = buildWeekTodo(x, { attempts: data.attempts, marks, today, packs, progress, perDay: perDayOf(data.settings), results: data.results }).filter((r) => rowFitsTests(r.key, tests))
          const full = rs.length > 0 && rs.every((r) => r.done >= r.n)
          const past = x.end < today
          return (
            <button key={x.n} onClick={() => setN(x.n)} aria-pressed={x.n === n}
              className={`min-w-0 flex-1 rounded-full py-1 text-xs font-black ${x.n === n ? 'bg-fg text-bg' : full ? 'bg-matcha text-ink' : past ? 'border-2 border-orange' : 'border border-line'} ${x.n === now?.n && x.n !== n ? 'text-accent' : ''}`}>W{x.n}</button>
          )
        })}
      </div>
      {w && <div className="text-xs font-semibold text-muted">{fmtUa(w.start)}–{fmtUa(w.end)}{w.n === now?.n ? ' · зараз' : w.end < today ? ' · минув' : ' · ще попереду'} · натисніть на завдання, щоб відкрити саму вправу</div>}
      <ul className="flex flex-col gap-2">{rows.map((r) => (
        // an official SCIO test: her checklist and self-analysis are below, in “Офіційні тести SCIO”
        <div key={r.key} onClick={r.key.startsWith('pdf-') ? () => document.getElementById('pdfs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : undefined} className={r.key.startsWith('pdf-') ? 'cursor-pointer [&_button]:pointer-events-none' : ''}>
          <Row r={r.key.startsWith('pdf-') ? { ...r, to: '', sub: r.done ? 'розбір учня — нижче, у «Офіційні тести SCIO» ↓' : 'ще не відкривала · розбір з’явиться нижче' } : r} attn={false} />
        </div>
      ))}</ul>
    </Card>
  )
}
