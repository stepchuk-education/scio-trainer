import { useContext, useEffect, useMemo, useState } from 'react'
import { applyTodoPlan, readTodoPlan, reorder, startKey, withTodoPlan, type TodoPlan } from '../../lib/teacherPlan'
import { saveSettingsAsTeacher } from '../../lib/repo'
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
  // a tap on a week in the path card opens that week here (as on her Today)
  useEffect(() => {
    const h = (e: Event) => { setN((e as CustomEvent<number>).detail); document.getElementById('todo-t')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
    window.addEventListener('scio:week', h)
    return () => window.removeEventListener('scio:week', h)
  }, [])
  const marks = useMemo(() => new Map(data.marks.map((m) => [m.topic, m])), [data.marks])
  const tests = readInfo(data.settings)?.tests ?? 'both'
  const packs = planOf(data.settings).packs
  const progress = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const w = weeks.find((x) => x.n === n)
  const plans = useMemo(() => readTodoPlan(data.settings), [data.settings])
  const rows = useMemo(() => (w ? applyTodoPlan(buildWeekTodo(w, { attempts: data.attempts, marks, today, packs, progress, perDay: perDayOf(data.settings), results: data.results, preview: true }).filter((r) => rowFitsTests(r.key, tests)), plans, w.n) : []), [w, data.attempts, marks, today, tests, plans])
  const start = startKey(rows)
  const reload = useContext(ReloadStudent)
  const [busy, setBusy] = useState(false)
  // the teacher's say: “first”, moved to a day, or back to the programme's order; the student sees it at once on her Today
  const setPlan = async (k: string, p: Omit<TodoPlan, 'k' | 'w'> | null) => {
    if (!w) return
    setBusy(true)
    try {
      // one “start here” per week; old weeks' entries drop out
      const next = plans.filter((x) => !(x.w === w.n && (x.k === k || (p?.a === 'start' && x.a === 'start'))) && x.w >= w.n - 1)
      if (p) next.push({ k, w: w.n, ...p })
      // with a dragged order: “start here” goes to the top of it, “down” to the bottom
      const ord = next.find((x) => x.w === w.n && x.a === 'order')
      if (ord?.o && p) ord.o = p.a === 'start' ? reorder(ord.o, k, 0) : reorder(ord.o, k, ord.o.length)
      await saveSettingsAsTeacher(withTodoPlan(data.settings, next))
      reload?.()
    } finally { setBusy(false) }
  }
  // drag (or ↑ ↓): the whole week's order is kept as the teacher left it; “down” marks become plain positions
  const move = async (k: string, to: number) => {
    if (!w) return
    const keys = rows.map((r) => r.key)
    if (keys.indexOf(k) === to) return
    setBusy(true)
    try {
      const next = plans.filter((x) => x.w >= w.n - 1 && !(x.w === w.n && (x.a === 'order' || x.a === 'down')))
      next.push({ k: '*order', w: w.n, a: 'order', o: reorder(keys, k, to) })
      await saveSettingsAsTeacher(withTodoPlan(data.settings, next))
      reload?.()
    } finally { setBusy(false) }
  }
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const canPlan = !!w && w.end >= today
  const done = rows.filter((r) => r.done >= r.n).length
  return (
    <Card className="flex scroll-mt-20 flex-col gap-3">
      <div id="todo-t" className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="h-title text-xl">Програма · to-do учня</div>
        <div className="text-sm font-bold">{done}/{rows.length} закрито</div>
      </div>
      <div className="flex gap-1">
        {weeks.map((x) => {
          const rs = buildWeekTodo(x, { attempts: data.attempts, marks, today, packs, progress, perDay: perDayOf(data.settings), results: data.results, preview: true }).filter((r) => rowFitsTests(r.key, tests))
          const full = rs.length > 0 && rs.every((r) => r.done >= r.n)
          const past = x.end < today
          return (
            <button key={x.n} onClick={() => setN(x.n)} aria-pressed={x.n === n}
              className={`min-w-0 flex-1 rounded-full py-1 text-xs font-black ${x.n === n ? 'bg-fg text-bg' : full ? 'bg-matcha text-ink' : past ? 'border-2 border-orange' : 'border border-line'} ${x.n === now?.n && x.n !== n ? 'text-accent' : ''}`}>W{x.n}</button>
          )
        })}
      </div>
      {w && <div className="text-xs font-semibold text-muted">{fmtUa(w.start)}–{fmtUa(w.end)}{w.n === now?.n ? ' · зараз' : w.end < today ? ' · минув' : ' · ще попереду'} · натисніть на завдання, щоб відкрити саму вправу. Ліворуч від завдання: ⠿ — перетягніть мишкою, ↑ ↓ — на крок, 📍 — start here (з чого почати), ⤓ — вниз, на потім. Виконане само йде вниз. Учень бачить це одразу.</div>}
      <ul className="flex flex-col gap-2">{rows.map((r, i) => (
        // an official SCIO test: her checklist and self-analysis are below, in “Офіційні тести SCIO”
        <div key={r.key}
          draggable={canPlan && !busy}
          onDragStart={(e) => { setDrag(r.key); e.dataTransfer.effectAllowed = 'move' }}
          onDragEnd={() => { setDrag(null); setOver(null) }}
          onDragOver={(e) => { if (!drag) return; e.preventDefault(); setOver(i) }}
          onDrop={(e) => { e.preventDefault(); if (drag) void move(drag, i); setDrag(null); setOver(null) }}
          className={`relative flex flex-col-reverse gap-1 rounded-2xl sm:flex-row sm:items-start sm:gap-1.5 ${drag === r.key ? 'opacity-40' : ''} ${over === i && drag && drag !== r.key ? 'outline-2 outline-dashed outline-orange' : ''}`}>
          {canPlan && (
            <div className="flex shrink-0 items-center justify-end gap-0.5 text-muted sm:self-center">
              {/* move: ↑ ⠿ ↓ in one column; the teacher's marks 📍 ⤓ in a second one — never taller than the row */}
              {/* phone: one small line under the task (↑ ↓ 📍 ⤓); computer: a column on the left with ⠿ to drag */}
              <div className="flex items-center sm:flex-col">
                <button disabled={busy || i === 0} onClick={() => void move(r.key, i - 1)} className="px-1 text-xs leading-none hover:text-fg disabled:opacity-20" aria-label="Вище">↑</button>
                <span className="hidden cursor-grab select-none px-1 text-base leading-tight active:cursor-grabbing sm:inline" title="Перетягніть, щоб змінити порядок">⠿</span>
                <button disabled={busy || i === rows.length - 1} onClick={() => void move(r.key, i + 1)} className="px-1 text-xs leading-none hover:text-fg disabled:opacity-20" aria-label="Нижче">↓</button>
              </div>
              <div className="flex items-center gap-1 sm:w-6 sm:flex-col">{r.done < r.n && <PlanControls r={r} busy={busy} set={(p) => void setPlan(r.key, p)} />}</div>
            </div>
          )}
          <div className="min-w-0 flex-1" onClick={r.key.startsWith('pdf-') ? () => document.getElementById('pdfs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) : undefined}>
            <div className={r.key.startsWith('pdf-') ? 'cursor-pointer [&_button]:pointer-events-none' : ''}>
              <Row r={r.key.startsWith('pdf-') ? { ...r, to: '', sub: r.done ? 'розбір учня — нижче, у «Офіційні тести SCIO» ↓' : 'ще не відкривала · розбір з’явиться нижче' } : r} attn={r.key === start} />
            </div>
          </div>
        </div>
      ))}</ul>
    </Card>
  )
}

/** In the row's gutter: 📍 move the pulsing “start here” to it, ⤓ leave it for later (to the bottom). */
function PlanControls({ r, busy, set }: { r: TodoRow; busy: boolean; set: (p: Omit<TodoPlan, 'k' | 'w'> | null) => void }) {
  const btn = 'grid h-6 w-6 place-items-center rounded-full text-[11px] disabled:opacity-40'
  return (
    <>
      <button disabled={busy} title={r.teacher === 'start' ? 'Start here ✓ — натисніть, щоб зняти' : 'Start here — почати з цього'} aria-pressed={r.teacher === 'start'}
        className={`${btn} ${r.teacher === 'start' ? 'bg-orange text-ink' : 'hover:bg-grey-200 dark:hover:bg-ink-800'}`} onClick={() => set(r.teacher === 'start' ? null : { a: 'start' })}>📍</button>
      <button disabled={busy} title={r.teacher === 'down' ? 'Внизу ✓ — натисніть, щоб повернути' : 'Вниз — на потім'} aria-pressed={r.teacher === 'down'}
        className={`${btn} font-black ${r.teacher === 'down' ? 'bg-fg text-bg' : 'hover:bg-grey-200 dark:hover:bg-ink-800'}`} onClick={() => set(r.teacher === 'down' ? null : { a: 'down' })}>⤓</button>
    </>
  )
}
