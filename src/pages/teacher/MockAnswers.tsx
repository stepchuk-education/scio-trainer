import { useState } from 'react'
import { SEALED_SETS, mockQuestions } from '../../lib/mock'
import { TASK_TYPES } from '../../lib/taskTypes'
import { fmtUa } from '../../lib/dates'
import ItemReview from './ItemReview'
import type { StudentData } from './useStudentData'
import type { ItemAttempt } from '../../lib/types'

/* In-app mock tests: every question with her answer, section by section. A tap opens the task as she saw it —
   her choice, the key and the explanation — so the teacher can go through the test with her. */

export default function MockAnswers({ data, exam }: { data: StudentData; exam: 'en' | 'gap' }) {
  const [open, setOpen] = useState<ItemAttempt | null>(null)
  const [onlyWrong, setOnlyWrong] = useState(false)
  // the answer she handed in: the latest mock attempt for each question of the set
  const last = new Map<string, ItemAttempt>()
  for (const a of data.attempts) if (a.context === 'mock' && (!last.get(a.item_id) || a.created_at > last.get(a.item_id)!.created_at)) last.set(a.item_id, a)
  const sets = SEALED_SETS.filter((s) => s.exam === exam).map((s) => ({ s, qs: mockQuestions(s) })).filter(({ qs }) => qs.some((q) => last.has(q.id)))
  if (!sets.length) return null
  return (
    <>
      {sets.map(({ s, qs }) => {
        const rows = qs.map((q) => ({ q, a: last.get(q.id) }))
        const day = rows.map((r) => r.a?.day ?? '').sort().pop() ?? ''
        const st = (a?: ItemAttempt) => (!a || a.skipped ? 'skip' : a.correct ? 'ok' : 'bad')
        return (
          <details key={s.id} className="mt-4 rounded-2xl border border-line p-3" open>
            <summary className="cursor-pointer font-bold">
              Відповіді · пробний тест {exam === 'en' ? 'English' : 'GAP'} {s.id.split('-')[1]} (тиждень {s.week}){day ? ` · ${fmtUa(day)}` : ''}
            </summary>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-muted">
              <span><span className="mr-1 inline-block h-3 w-3 rounded bg-matcha align-middle" />правильно</span>
              <span><span className="mr-1 inline-block h-3 w-3 rounded bg-orange align-middle" />помилка</span>
              <span><span className="mr-1 inline-block h-3 w-3 rounded border border-line align-middle" />пропуск</span>
              <label className="ml-auto flex items-center gap-1.5"><input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />лише помилки й пропуски</label>
            </div>
            <p className="mt-1 text-xs text-muted">Натисніть номер — відкриється завдання: що вона обрала, ключ і пояснення.</p>
            {TASK_TYPES.filter((t) => t.exam === exam).map((t) => {
              const part = rows.filter((r) => r.q.type === t.id)
              if (!part.length) return null
              const ok = part.filter((r) => st(r.a) === 'ok').length
              const shown = onlyWrong ? part.filter((r) => st(r.a) !== 'ok') : part
              return (
                <div key={t.id} className="mt-3">
                  <div className="text-sm font-bold">{t.ua} <span className="font-semibold text-muted">· {ok} з {part.length}</span></div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {shown.map(({ q, a }) => {
                      const k = st(a)
                      return (
                        <button key={q.n} disabled={!a} onClick={() => a && setOpen(a)} title={k === 'ok' ? 'правильно' : k === 'bad' ? 'помилка' : 'пропуск'}
                          className={`h-9 w-9 rounded-lg text-sm font-black tabular-nums ${k === 'ok' ? 'bg-matcha text-ink' : k === 'bad' ? 'bg-orange text-ink' : 'border border-line text-muted'}`}>{q.n}</button>
                      )
                    })}
                    {!shown.length && <span className="text-xs text-muted">усе правильно ✓</span>}
                  </div>
                </div>
              )
            })}
          </details>
        )
      })}
      {open && <ItemReview attempt={open} onClose={() => setOpen(null)} />}
    </>
  )
}
