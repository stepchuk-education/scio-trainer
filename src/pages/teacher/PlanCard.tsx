import { useContext, useMemo, useState } from 'react'
import { applyTodoPlan, readTodoPlan, withTodoPlan, type TodoPlan } from '../../lib/teacherPlan'
import { saveSettingsAsTeacher } from '../../lib/repo'
import { addDays } from '../../lib/dates'
import { ReloadStudent } from './HelpCard'
import type { TodoRow } from '../../lib/todo'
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
  const plans = useMemo(() => readTodoPlan(data.settings), [data.settings])
  const rows = useMemo(() => (w ? applyTodoPlan(buildWeekTodo(w, { attempts: data.attempts, marks, today, packs, progress, perDay: perDayOf(data.settings), results: data.results }).filter((r) => rowFitsTests(r.key, tests)), plans, w.n, today) : []), [w, data.attempts, marks, today, tests, plans])
  const reload = useContext(ReloadStudent)
  const [busy, setBusy] = useState(false)
  // the teacher's say: “first”, moved to a day, or back to the programme's order; the student sees it at once on her Today
  const setPlan = async (k: string, p: Omit<TodoPlan, 'k' | 'w'> | null) => {
    if (!w) return
    setBusy(true)
    try {
      const next = plans.filter((x) => !(x.k === k && x.w === w.n) && x.w >= w.n - 1) // old weeks' entries drop out
      if (p) next.push({ k, w: w.n, ...p })
      await saveSettingsAsTeacher(withTodoPlan(data.settings, next))
      reload?.()
    } finally { setBusy(false) }
  }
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
      {w && <div className="text-xs font-semibold text-muted">{fmtUa(w.start)}–{fmtUa(w.end)}{w.n === now?.n ? ' · зараз' : w.end < today ? ' · минув' : ' · ще попереду'} · натисніть на завдання, щоб відкрити саму вправу. Під кожним: ⬆ «зробити першим» або 📅 перенести на день — учень одразу бачить це у своєму to-do.</div>}
      <ul className="flex flex-col gap-2">{rows.map((r) => (
        // an official SCIO test: her checklist and self-analysis are below, in “Офіційні тести SCIO”
        <div key={r.key} onClick={r.key.startsWith('pdf-') ? () => document.getElementById('pdfs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : undefined} className={r.key.startsWith('pdf-') ? 'cursor-pointer [&_button]:pointer-events-none' : ''}>
          <Row r={r.key.startsWith('pdf-') ? { ...r, to: '', sub: r.done ? 'розбір учня — нижче, у «Офіційні тести SCIO» ↓' : 'ще не відкривала · розбір з’явиться нижче' } : r} attn={false} />
          {r.done < r.n && w && w.end >= today && <PlanControls r={r} today={today} busy={busy} set={(p) => void setPlan(r.key, p)} />}
        </div>
      ))}</ul>
    </Card>
  )
}

/** Under a row of the student's to-do: “first”, “move to a day”, a short comment, or back to the programme's order. */
function PlanControls({ r, today, busy, set }: { r: TodoRow; today: string; busy: boolean; set: (p: Omit<TodoPlan, 'k' | 'w'> | null) => void }) {
  const t = r.teacher
  const [open, setOpen] = useState(false)
  const chip = 'rounded-full border border-line px-2.5 py-0.5 text-[11px] font-bold hover:border-fg/40 disabled:opacity-50'
  // folded until needed: one small “⋯ план” per row (open when the row already has the teacher's plan)
  if (!t && !open) return <div className="-mt-1 flex justify-end pr-2"><button onClick={() => setOpen(true)} className="text-[11px] font-bold text-muted hover:text-fg">⋯ змінити порядок</button></div>
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1.5 pl-12" onClick={(e) => e.stopPropagation()}>
      <button disabled={busy} className={`${chip} ${t?.a === 'first' ? '!border-orange bg-orange/15' : ''}`} onClick={() => set(t?.a === 'first' ? null : { a: 'first', n: t?.n })}>⬆ першим</button>
      <label className={`${chip} flex cursor-pointer items-center gap-1 ${t?.a === 'later' ? '!border-orange bg-orange/15' : ''}`}>
        📅 {t?.a === 'later' && t.d ? `на ${t.d.slice(8)}.${t.d.slice(5, 7)}` : 'перенести на…'}
        <input type="date" min={addDays(today, 1)} value={t?.a === 'later' ? t.d ?? '' : ''} disabled={busy} className="w-0 opacity-0"
          onChange={(e) => e.target.value && set({ a: 'later', d: e.target.value, n: t?.n })} onClick={(e) => (e.currentTarget as HTMLInputElement).showPicker?.()} />
      </label>
      {t && <button disabled={busy} className={chip} onClick={() => { const n = window.prompt('Коментар для учня (коротко, необов’язково):', t.n ?? ''); if (n !== null) set({ a: t.a, d: t.d, n: n.trim() || undefined }) }}>✎ коментар</button>}
      {t && <button disabled={busy} className={chip} onClick={() => set(null)}>✕ як у програмі</button>}
    </div>
  )
}
