import type { StudentSettings } from './types'
import type { TodoRow } from './todo'
import { readTag, withTag } from './info'

/* The teacher's say in the student's to-do: where to START (the pulsing “start here” moves to that task, on top),
   and what to leave for LATER (to the bottom). Kept in the student's settings (todo: entries), so the student
   sees it on her Today; the teacher sets it on her page. */

export interface TodoPlan { /** row key */ k: string; /** programme week */ w: number; a: 'start' | 'down' }

export function readTodoPlan(s: StudentSettings): TodoPlan[] {
  // earlier entries: 'first' = start, 'later' = down
  return readTag<{ k: string; w: number; a: string }>(s, 'todo:').map((p) => ({ k: p.k, w: p.w, a: p.a === 'start' || p.a === 'first' ? 'start' : 'down' }))
}
export const withTodoPlan = (s: StudentSettings, plans: TodoPlan[]) => withTag(s, 'todo:', plans)

/** Rows of a week with the teacher's plan: the “start here” task on top, the “later” ones at the bottom. */
export function applyTodoPlan(rows: TodoRow[], plans: TodoPlan[], weekN: number): TodoRow[] {
  const mine = new Map(plans.filter((p) => p.w === weekN).map((p) => [p.k, p.a]))
  const out = rows.map((r) => { const a = mine.get(r.key); return a ? { ...r, teacher: a } : r })
  const rank = (r: TodoRow) => (r.teacher === 'start' ? 0 : r.teacher === 'down' ? 2 : 1)
  return out.map((r, i) => ({ r, i })).sort((a, b) => rank(a.r) - rank(b.r) || a.i - b.i).map((x) => x.r)
}

/** Which row gets the pulsing “start here”: the teacher's choice while it is not done, else the first open one. */
export function startKey(rows: TodoRow[]): string | undefined {
  const t = rows.find((r) => r.teacher === 'start' && r.done < r.n)
  return (t ?? rows.find((r) => r.done < r.n && r.teacher !== 'down') ?? rows.find((r) => r.done < r.n))?.key
}
