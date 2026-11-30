import type { ItemAttempt } from './types'
import { shuffle } from './words'

/** Latest attempt per item. */
export function latestByItem(attempts: ItemAttempt[]): Map<string, ItemAttempt> {
  const m = new Map<string, ItemAttempt>()
  for (const a of attempts) {
    const cur = m.get(a.item_id)
    if (!cur || a.created_at > cur.created_at) m.set(a.item_id, a)
  }
  return m
}

/** Items whose latest attempt was wrong or skipped → growth points to review. */
export function growthPoints<T extends { id: string }>(items: T[], attempts: ItemAttempt[]): T[] {
  const last = latestByItem(attempts)
  return items.filter((i) => { const a = last.get(i.id); return !!a && !a.correct })
}

/**
 * Pick n items for a practice set: never-seen first, then growth points, then the rest
 * (oldest first) — so repeated sets keep moving through the material.
 */
export function pickSet<T extends { id: string }>(items: T[], attempts: ItemAttempt[], n: number): T[] {
  const last = latestByItem(attempts)
  const fresh = shuffle(items.filter((i) => !last.has(i.id)))
  const wrong = shuffle(items.filter((i) => last.has(i.id) && !last.get(i.id)!.correct))
  const rest = items.filter((i) => last.get(i.id)?.correct).sort((a, b) => last.get(a.id)!.created_at.localeCompare(last.get(b.id)!.created_at))
  return [...fresh, ...wrong, ...rest].slice(0, n)
}

/** Distinct items attempted between two days (inclusive). */
export function attemptedBetween(attempts: ItemAttempt[], from: string, to: string, filter: (a: ItemAttempt) => boolean = () => true): number {
  return new Set(attempts.filter((a) => a.day >= from && a.day <= to && filter(a)).map((a) => a.item_id)).size
}
