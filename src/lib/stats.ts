import type { WordProgress, ReviewLog, GameSession, Word } from './types'
import { isDone, isDueReview, pace, dailyGoal, streak } from './srs'
import { WORDS_DEADLINE } from './program'

export interface WordStats { total: number; known: number; learned: number; notYet: number; fresh: number; remaining: number; due: number; /** learned at least once (or known): forgetting in a review does not undo it */ ever: number }

/** A word counts as done once learned (or known); a lapse in a review sends it back to reviews only. */
export function everLearned(p: WordProgress | undefined): boolean {
  if (!p) return false
  return p.status === 'known' || p.status === 'learned' || (p.reps ?? 0) > 0
}

export function wordStats(words: Word[], map: Map<string, WordProgress>, today: string): WordStats {
  const s: WordStats = { total: words.length, known: 0, learned: 0, notYet: 0, fresh: 0, remaining: 0, due: 0, ever: 0 }
  for (const w of words) {
    const p = map.get(w.id)
    const st = p?.status ?? 'new'
    if (st === 'known') s.known++
    else if (st === 'learned') s.learned++
    else if (st === 'not_yet') s.notYet++
    else s.fresh++
    if (isDueReview(p, today)) s.due++
    if (everLearned(p)) s.ever++
  }
  s.remaining = s.notYet + s.fresh
  return s
}

export function paceInfo(stats: WordStats, today: string) {
  const p = pace(stats.remaining, today, WORDS_DEADLINE)
  return { pace: p, goal: dailyGoal(p) }
}

export function activeDays(logs: ReviewLog[], games: GameSession[], extra: Array<{ day: string }> = []): Set<string> {
  return new Set([...logs.map((l) => l.day), ...games.map((g) => g.day), ...extra.map((x) => x.day)])
}

/** Streak counts any activity: cards, games, exercises. */
export function streakOf(logs: ReviewLog[], games: GameSession[], today: string, extra: Array<{ day: string }> = []) {
  return streak(activeDays(logs, games, extra), today)
}

/** New words (first-time decisions) made on a given day. */
export function newWordsOn(logs: ReviewLog[], day: string): number {
  return logs.filter((l) => l.day === day && (l.action === 'know' || l.action === 'learned')).length
}

export function reviewsOn(logs: ReviewLog[], day: string): number {
  return logs.filter((l) => l.day === day).length
}

export { isDone }
