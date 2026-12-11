import type { ItemAttempt } from './types'

/* Content that was replaced keeps the work already done: an answer on a retired item counts for the item
   that took its place in the plan (same week, same slot). So a student who did the old short texts
   in weeks 1–2 keeps her progress, while a new student sees only the new items from week 1.
   Used only for plan / to-do / progress — never for mistakes or Growth points. */

const REPLACED: Record<string, string> = {}
for (let i = 1; i <= 13; i++) REPLACED[`st-${String(i).padStart(2, '0')}`] = `sc-${String(i).padStart(2, '0')}`
for (const m of ['mk1', 'mk2']) for (let i = 1; i <= 4; i++) REPLACED[`${m}-st-${i}`] = `${m}-sc-${i}`

/** The attempts plus a credited copy for each replaced item she has not answered in its new form. */
export function withRetiredCredit(attempts: ItemAttempt[]): ItemAttempt[] {
  const have = new Set(attempts.map((a) => a.item_id))
  const extra: ItemAttempt[] = []
  for (const a of attempts) {
    const to = REPLACED[a.item_id]
    if (to && !have.has(to)) { extra.push({ ...a, id: `${a.id}~credit`, item_id: to }); have.add(to) }
  }
  return extra.length ? [...attempts, ...extra] : attempts
}
