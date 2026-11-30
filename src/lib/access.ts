import { currentWeek, getWeeks } from './program'
import type { WeekStatus } from './types'

/**
 * Which program weeks are open for the student.
 * - up to the current week (week 1 is open before the program starts)
 * - after 30 Jan (phase 2) everything from phase 1 is open
 * - plus weeks the teacher unlocked early (week_status.unlocked)
 */
export function openWeeks(today: string, attempt2: string, statuses: WeekStatus[]): { cur: number; unlocked: Set<number> } {
  const weeks = getWeeks(attempt2)
  const w = currentWeek(today, attempt2)
  let cur: number
  if (!w) cur = today < weeks[0].start ? 1 : 99
  else cur = w.phase === 2 ? 99 : w.n
  return { cur, unlocked: new Set(statuses.filter((s) => s.unlocked).map((s) => s.week_n)) }
}

export function isWeekOpen(week: number, a: { cur: number; unlocked: Set<number> }, teacher = false): boolean {
  return teacher || week <= a.cur || a.unlocked.has(week)
}

export function opensOn(week: number, attempt2: string): string | undefined {
  return getWeeks(attempt2).find((w) => w.n === week)?.start
}
