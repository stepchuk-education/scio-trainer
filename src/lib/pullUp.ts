import type { ItemAttempt, TheoryMark, Word, WordProgress } from './types'
import type { Pack } from './words'
import { theoryTopics, type TheoryTopic } from './theory'
import { workoutWords } from './wordPlan'
import { useMemo } from 'react'
import { useAllWords, useAttempts, usePacks, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { currentWeek, getWeeks } from './program'
import { withDict } from './dictionary'
import { reviewMcq, reviewWf } from './items'
import { growthPoints } from './practice'
import { useAccess } from './hooks'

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
  /** tasks whose last answer was wrong or skipped (word formation, grammar, GAP/English tasks, texts) */
  tasks: { wf: number; mcq: number; total: number }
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
  isOpen?: (week: number) => boolean
}): PullUp {
  const open = inp.isOpen ?? ((w: number) => w <= inp.weekN)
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
    .filter((t) => open(t.week))
    .flatMap((t) => {
      const s = inp.marks.get(t.id)?.status
      return s === 'review' || s === 'lost' ? [{ ...t, status: s }] : []
    })
  const wwIds = new Set(workout.flatMap((x) => x.words.map((w) => w.id)))
  const cardIds = new Set(words.map((w) => w.id))
  const tasks = (() => {
    const at = inp.attempts.filter((a) => !a.item_id.startsWith('ww:'))
    const wf = growthPoints(reviewWf().filter((i) => open(i.week)), at).length
    const mcq = growthPoints(reviewMcq().filter((i) => open(i.week)), at).length
    return { wf, mcq, total: wf + mcq }
  })()
  return { words, workout, theory, tasks, total: cardIds.size + [...wwIds].filter((id) => !cardIds.has(id)).length + theory.length + tasks.total }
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
  const acc = useAccess(sid, false)
  const weekN = currentWeek(today, settings.attempt2)?.n ?? (getWeeks(settings.attempt2).find((w) => w.start > today) ? 0 : 99)
  return useMemo(() => pullUp({ words: withDict(words, map), packs, progress: map, attempts: attempts ?? [], marks, weekN: Math.max(1, weekN), isOpen: acc.isOpen }), [words, map, packs, attempts, marks, weekN, acc])
}

/** Words that keep escaping her, most recent first: “not yet”, failed in the workout, and “I know it” then forgotten in a review.
    A few of them go into every daily cards session (she does not have to open “Підтягнути” for them). */
export function troubleIds(p: PullUp, logs: Array<{ word_id: string; action: string; created_at: string }>, attempts: ItemAttempt[]): string[] {
  const at = new Map<string, string>()
  const put = (id: string, ts: string) => { if (!at.has(id) || ts > at.get(id)!) at.set(id, ts) }
  const knew = new Map<string, string>()
  for (const l of logs) if (l.action === 'know' && (!knew.has(l.word_id) || l.created_at < knew.get(l.word_id)!)) knew.set(l.word_id, l.created_at)
  for (const l of logs) {
    if (l.action === 'review_fail' || l.action === 'not_yet') put(l.word_id, l.created_at)
    if (l.action === 'review_fail' && knew.has(l.word_id) && l.created_at > knew.get(l.word_id)!) put(l.word_id, l.created_at)
  }
  for (const a of attempts) if (a.item_id.startsWith('ww:') && !a.item_id.startsWith('ww:~') && !a.correct) put(a.item_id.slice(3), a.created_at)
  const fix = fixIds(p)
  // “not yet” / failed workout words always count; a forgotten review counts until she remembers it again
  const ok = new Map<string, string>()
  for (const l of logs) if ((l.action === 'review_ok' || l.action === 'learned') && (!ok.has(l.word_id) || l.created_at > ok.get(l.word_id)!)) ok.set(l.word_id, l.created_at)
  return [...at.entries()].filter(([id, ts]) => fix.has(id) || !ok.has(id) || ok.get(id)! < ts).sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id)
}

/** Minutes the whole “Підтягнути” takes — one formula for the student's row and the teacher's card:
    a word ≈ 0.6 min (cards, 3 rounds), a word-formation sentence ≈ 0.8, another task ≈ 1.5, a theory topic ≈ 5 (re-read). */
export function pullUpMinutes(p: PullUp): number {
  const words = new Set([...p.words, ...p.workout.flatMap((x) => x.words)].map((w) => w.id)).size
  return Math.round(words * 0.6 + p.tasks.wf * 0.8 + p.tasks.mcq * 1.5 + p.theory.length * 5)
}
