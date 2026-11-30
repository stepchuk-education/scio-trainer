import type { WordProgress, ReviewAction } from './types'
import { addDays } from './dates'

/** Gentle spaced repetition: 1 → 3 → 7 → 14 → 30 → 60 days. */
export const LADDER = [1, 3, 7, 14, 30, 60]

export function blank(student_id: string, word_id: string): WordProgress {
  return { student_id, word_id, status: 'new', due: null, interval: 0, reps: 0, lapses: 0, updated_at: new Date(0).toISOString() }
}

export function apply(p: WordProgress, action: ReviewAction, today: string, now = new Date()): WordProgress {
  const ts = now.toISOString()
  switch (action) {
    case 'know':
      return { ...p, status: 'known', due: null, interval: 0, updated_at: ts }
    case 'learned':
      return { ...p, status: 'learned', due: addDays(today, LADDER[0]), interval: LADDER[0], reps: p.reps + 1, updated_at: ts }
    case 'not_yet':
      return { ...p, status: 'not_yet', due: addDays(today, 1), interval: 0, updated_at: ts }
    case 'review_ok': {
      const idx = LADDER.indexOf(p.interval)
      const next = LADDER[Math.min(LADDER.length - 1, idx < 0 ? 1 : idx + 1)]
      return { ...p, status: 'learned', due: addDays(today, next), interval: next, reps: p.reps + 1, updated_at: ts }
    }
    case 'review_fail':
      return { ...p, status: 'not_yet', due: addDays(today, 1), interval: 0, lapses: p.lapses + 1, updated_at: ts }
  }
}

export const isDone = (p?: WordProgress) => p?.status === 'known' || p?.status === 'learned'
export const isDueReview = (p: WordProgress | undefined, today: string) =>
  p?.status === 'learned' && !!p.due && p.due <= today

/** Words left (new + not yet) ÷ days until deadline (inclusive). */
export function pace(remaining: number, today: string, deadline: string): number | null {
  const days = Math.round((Date.parse(deadline) - Date.parse(today)) / 86400000) + 1
  if (days <= 0) return null
  return remaining / days
}

export function dailyGoal(p: number | null): number {
  if (p == null) return 3
  return Math.max(3, Math.ceil(p))
}

/** Consecutive active days ending today (or yesterday, if today not started yet). */
export function streak(activeDays: Set<string>, today: string): number {
  let d = activeDays.has(today) ? today : addDays(today, -1)
  let n = 0
  while (activeDays.has(d)) { n++; d = addDays(d, -1) }
  return n
}
