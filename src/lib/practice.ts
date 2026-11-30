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

/**
 * For texts with several questions (gap texts, long reading): choose one whole text.
 * Order: a text not tried yet (earliest week first) → a text with growth points → the one tried longest ago.
 */
export function pickTextSet<T extends { id: string; set?: string; week: number }>(items: T[], attempts: ItemAttempt[]): T[] {
  const last = latestByItem(attempts)
  const sets = new Map<string, T[]>()
  for (const i of items) if (i.set) sets.set(i.set, [...(sets.get(i.set) ?? []), i])
  const list = [...sets.values()]
  const fresh = list.filter((xs) => xs.every((x) => !last.has(x.id))).sort((a, b) => a[0].week - b[0].week)
  if (fresh.length) return fresh[0]
  const wrong = list.filter((xs) => xs.some((x) => last.has(x.id) && !last.get(x.id)!.correct))
  if (wrong.length) return wrong[0]
  const age = (xs: T[]) => Math.max(...xs.map((x) => Date.parse(last.get(x.id)?.created_at ?? '1970')))
  return list.sort((a, b) => age(a) - age(b))[0] ?? []
}
