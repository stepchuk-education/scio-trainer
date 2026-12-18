import type { StudentSettings } from './types'
import type { TodoRow } from './todo'
import { readTag, withTag } from './info'

/* The teacher's say in the student's to-do: a task “first” (do it next), or moved to a day (“we do it together on Monday”).
   Kept in the student's settings (todo: entries), so the student sees it on her Today; the teacher sets it on her page. */

export interface TodoPlan { /** row key */ k: string; /** programme week */ w: number; a: 'first' | 'later'; /** the day it moves to */ d?: string; /** a short word from the teacher */ n?: string }

export const readTodoPlan = (s: StudentSettings) => readTag<TodoPlan>(s, 'todo:')
export const withTodoPlan = (s: StudentSettings, plans: TodoPlan[]) => withTag(s, 'todo:', plans)

const WD = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
export const dayUa = (d: string) => `${WD[new Date(d + 'T12:00:00Z').getUTCDay()]} ${d.slice(8)}.${d.slice(5, 7)}`

/** Rows of a week with the teacher's plan: “first” on top, moved ones at the bottom until their day comes. */
export function applyTodoPlan(rows: TodoRow[], plans: TodoPlan[], weekN: number, today: string): TodoRow[] {
  const mine = new Map(plans.filter((p) => p.w === weekN).map((p) => [p.k, p]))
  const out = rows.map((r) => { const p = mine.get(r.key); return p ? { ...r, teacher: { a: p.a, d: p.d, n: p.n, waiting: p.a === 'later' && !!p.d && p.d > today } } : r })
  const rank = (r: TodoRow) => (!r.teacher ? 1 : r.teacher.waiting ? 2 : 0)
  return out.map((r, i) => ({ r, i })).sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r)
}

/** The line the student (and the teacher) sees under a row. */
export function planNote(t: NonNullable<TodoRow['teacher']>): string {
  const n = t.n ? ` · «${t.n}»` : ''
  if (t.a === 'first') return `👩‍🏫 Викладач: зробити першим${n}`
  return t.waiting ? `📅 Перенесено на ${dayUa(t.d!)} — разом з викладачем${n}` : `📅 Сьогодні — як домовились з викладачем${n}`
}
