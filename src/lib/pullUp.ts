import type { ItemAttempt, TheoryMark, Word, WordProgress } from './types'
import type { Pack } from './words'
import { theoryTopics, type TheoryTopic } from './theory'
import { workoutWords } from './wordPlan'
import { useMemo } from 'react'
import { useAllWords, useAttempts, usePacks, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { currentWeek, getWeeks } from './program'
import { withDict } from './dictionary'

/**
 * “Підтягнути” — what she worked through but did not master yet.
 * Not a debt: the task counts as done; this list only helps her come back to the weak spots.
 *  · words she marked “not yet” or forgot in a review;
 *  · words of a finished workout that failed (tried, never passed);
 *  · theory and secrets she marked ↻ (review) or ? (lost).
 */
export interface PullUp {
  /** “not yet” / forgotten words (cards) */
  words: Word[]
  /** workout words tried but not passed, by pack */
  workout: { pack: number; title: string; words: Word[] }[]
  theory: (TheoryTopic & { status: 'review' | 'lost' })[]
  total: number
}

export function pullUp(inp: {
  words: Word[]
  packs: Pack[]
  progress: Map<string, WordProgress>
  attempts: ItemAttempt[]
  marks: Map<string, TheoryMark>
  /** current programme week: only material that is already open */
  weekN: number
}): PullUp {
  const st = (id: string) => inp.progress.get(id)?.status ?? 'new'
  const words = inp.words.filter((w) => st(w.id) === 'not_yet')
  const tried = new Set<string>(), passed = new Set<string>()
  for (const a of inp.attempts) {
    if (!a.item_id.startsWith('ww:') || a.item_id.startsWith('ww:~')) continue
    const id = a.item_id.slice(3)
    tried.add(id)
    if (a.correct) passed.add(id)
  }
  const workout = inp.packs
    .filter((p) => p.week <= inp.weekN)
    .map((p) => ({ pack: p.pack, title: p.title, words: workoutWords(p, inp.progress).filter((w) => tried.has(w.id) && !passed.has(w.id) && st(w.id) !== 'known') }))
    .filter((x) => x.words.length)
  const theory = theoryTopics()
    .filter((t) => t.week <= inp.weekN)
    .flatMap((t) => {
      const s = inp.marks.get(t.id)?.status
      return s === 'review' || s === 'lost' ? [{ ...t, status: s }] : []
    })
  const wwIds = new Set(workout.flatMap((x) => x.words.map((w) => w.id)))
  const cardIds = new Set(words.map((w) => w.id))
  return { words, workout, theory, total: cardIds.size + [...wwIds].filter((id) => !cardIds.has(id)).length + theory.length }
}

/** ids for the “fix” cards deck: not-yet words + failed workout words */
export const fixIds = (p: PullUp) => new Set([...p.words.map((w) => w.id), ...p.workout.flatMap((x) => x.words.map((w) => w.id))])

/** The student's “Підтягнути” list (open material only). */
export function usePullUp(sid: string): PullUp {
  const settings = useSettings(sid)
  const today = useToday()
  const map = useProgressMap(sid)
  const words = useAllWords(sid)
  const packs = usePacks(sid)
  const attempts = useAttempts(sid)
  const marks = useTheoryMarks(sid)
  const weekN = currentWeek(today, settings.attempt2)?.n ?? (getWeeks(settings.attempt2).find((w) => w.start > today) ? 0 : 99)
  return useMemo(() => pullUp({ words: withDict(words, map), packs, progress: map, attempts: attempts ?? [], marks, weekN: Math.max(1, weekN) }), [words, map, packs, attempts, marks, weekN])
}
