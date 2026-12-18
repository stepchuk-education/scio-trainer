import type { StudentSettings } from './types'
import type { TodoRow } from './todo'
import { readTag, withTag } from './info'

/* The teacher's say in the student's to-do: where to START (the pulsing “start here” moves to that task, on top),
   and what to leave for LATER (to the bottom). Kept in the student's settings (todo: entries), so the student
   sees it on her Today; the teacher sets it on her page. */

export interface TodoPlan { /** row key (“*order” for the order entry) */ k: string; /** programme week */ w: number; a: 'start' | 'down' | 'order'; /** the teacher's order of the week's rows (dragged) */ o?: string[] }

export function readTodoPlan(s: StudentSettings): TodoPlan[] {
  // earlier entries: 'first' = start, 'later' = down
  return readTag<{ k: string; w: number; a: string; o?: string[] }>(s, 'todo:').map((p) => (p.a === 'order' ? { k: '*order', w: p.w, a: 'order' as const, o: p.o ?? [] } : { k: p.k, w: p.w, a: p.a === 'start' || p.a === 'first' ? 'start' as const : 'down' as const }))
}
export const withTodoPlan = (s: StudentSettings, plans: TodoPlan[]) => withTag(s, 'todo:', plans)

/** Rows of a week with the teacher's plan. With an order she dragged: exactly that order (new rows after it);
    without: the “start here” task on top, the “later” ones at the bottom. */
export function applyTodoPlan(rows: TodoRow[], plans: TodoPlan[], weekN: number): TodoRow[] {
  const week = plans.filter((p) => p.w === weekN)
  const mine = new Map(week.filter((p) => p.a !== 'order').map((p) => [p.k, p.a as 'start' | 'down']))
  const order = week.find((p) => p.a === 'order')?.o
  const out = rows.map((r) => { const a = mine.get(r.key); return a ? { ...r, teacher: a } : r })
  const pos = (r: TodoRow, i: number) => { const k = order ? order.indexOf(r.key) : -1; return k >= 0 ? k : 1000 + i }
  const rank = (r: TodoRow) => (r.teacher === 'start' ? 0 : r.teacher === 'down' ? 2 : 1)
  // what she has finished sinks to the bottom by itself
  const fin = (r: TodoRow) => (r.n > 0 && r.done >= r.n ? 1 : 0)
  return out.map((r, i) => ({ r, i })).sort((a, b) => fin(a.r) - fin(b.r) || (order ? pos(a.r, a.i) - pos(b.r, b.i) : rank(a.r) - rank(b.r) || a.i - b.i)).map((x) => x.r)
}

/** A new order of the week's rows: the dragged one moved to a place; “start here” / “down” become plain positions. */
export function reorder(keys: string[], from: string, toIndex: number): string[] {
  const rest = keys.filter((k) => k !== from)
  rest.splice(Math.max(0, Math.min(toIndex, rest.length)), 0, from)
  return rest
}

/** Which row gets the pulsing “start here”: the teacher's choice while it is not done, else the first open one. */
export function startKey(rows: TodoRow[]): string | undefined {
  const t = rows.find((r) => r.teacher === 'start' && r.done < r.n)
  return (t ?? rows.find((r) => r.done < r.n && r.teacher !== 'down') ?? rows.find((r) => r.done < r.n))?.key
}
