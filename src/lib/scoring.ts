import { TASK_TYPES, type Exam } from './taskTypes'

export const PENALTY = 1 / 3

export interface Counts { correct: number; wrong: number; skipped: number }

/** Score of a section: +1 / −⅓ / 0, or no penalty for word formation (53–60). */
export function sectionScore(c: Counts, noPenalty = false): number {
  return c.correct - (noPenalty ? 0 : c.wrong * PENALTY)
}

/**
 * Total score. If wrong answers in no-penalty items (English 53–60) are known
 * separately, pass them as `wrongNoPenalty` — they are excluded from the penalty.
 */
export function totalScore(c: Counts & { wrongNoPenalty?: number }): number {
  const penalised = c.wrong - (c.wrongNoPenalty ?? 0)
  return c.correct - penalised * PENALTY
}

/** Expected points of answering a 4-option item after eliminating `k` options. */
export function expectedValue(eliminated: number, options = 4): number {
  const left = options - eliminated
  if (left <= 0) return 0
  const p = 1 / left
  return p - (1 - p) * PENALTY
}

/** Synonym + antonym: both parts must be right; `k1`, `k2` eliminated in each part. */
export function expectedValuePair(k1: number, k2: number): number {
  const p = (1 / (4 - k1)) * (1 / (4 - k2))
  return p - (1 - p) * PENALTY
}

/** Score an attempt from answers keyed by item number (1-based). */
export function scoreAnswers(
  exam: Exam,
  answers: Record<number, 'correct' | 'wrong' | 'skipped'>,
): { score: number; byType: Record<string, Counts & { score: number }> } {
  const byType: Record<string, Counts & { score: number }> = {}
  let score = 0
  for (const t of TASK_TYPES.filter((x) => x.exam === exam)) {
    const c: Counts = { correct: 0, wrong: 0, skipped: 0 }
    for (let q = t.range[0]; q <= t.range[1]; q++) c[answers[q] ?? 'skipped']++
    const s = sectionScore(c, t.noPenalty)
    byType[t.id] = { ...c, score: s }
    score += s
  }
  return { score, byType }
}

export const round2 = (x: number) => Math.round(x * 100) / 100
