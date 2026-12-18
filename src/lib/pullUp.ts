import type { ItemAttempt, TheoryMark, Word, WordProgress } from './types'
import type { Pack } from './words'
import { theoryTopics, type TheoryTopic } from './theory'
import { workoutWords } from './wordPlan'
import { useMemo } from 'react'
import { useAllWords, useAttempts, usePacks, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { currentWeek, getWeeks } from './program'
import { withDict } from './dictionary'
import { reviewMcq, reviewWf, statKey } from './items'
import { TASK_TYPES } from './taskTypes'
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

/** One block of “Підтягнути”: a short piece she can close on its own (a few minutes), not one big hour. */
export interface PullBlock {
  key: string
  icon: string
  title: string
  /** what the count is: “слів”, “речень”, “питань”, “тем” */
  n: number
  unit: string
  min: number
  /** where it opens; a block of texts / recordings opens a list of them (sets) */
  to?: string
  sets?: Array<{ key: string; title: string; n: number; to: string }>
  /** a big block is done in rounds of 10 */
  rounds?: boolean
  /** what is inside (for the teacher's card): the words, or the task ids */
  words?: Word[]
  ids?: string[]
}

// the names of the test's tasks in English — the same words as in the to-do, for the student and the teacher
const typeLabel = (k: string) => (k.startsWith('grammar') ? 'Grammar' : (() => { const t = TASK_TYPES.find((x) => x.id === k); return t ? `${t.exam === 'gap' ? 'GAP · ' : ''}${t.en}` : k })())

/** “Підтягнути” as blocks — the same for the student's page and the teacher's card. */
export function pullUpBlocks(p: PullUp, attempts: ItemAttempt[], isOpen: (week: number) => boolean): PullBlock[] {
  const out: PullBlock[] = []
  const words = new Set([...p.words, ...p.workout.flatMap((x) => x.words)].map((w) => w.id)).size
  if (p.words.length) out.push({ key: 'words', icon: '🃏', title: 'Words — cards, 3 rounds', n: p.words.length, unit: 'слів', min: Math.max(2, Math.round(p.words.length * 0.6)), to: '/study?set=fix', words: p.words })
  for (const x of p.workout) out.push({ key: `ww${x.pack}`, icon: '💪', title: `Words workout · pack ${x.pack}`, n: x.words.length, unit: 'слів', min: Math.max(2, Math.round(x.words.length * 1.5)), to: `/workout?pack=${x.pack}&scope=left`, words: x.words })
  const at = attempts.filter((a) => !a.item_id.startsWith('ww:'))
  const wf = growthPoints(reviewWf().filter((i) => isOpen(i.week)), at)
  if (wf.length) out.push({ key: 'wf', icon: '🧩', title: 'Word formation', n: wf.length, unit: 'речень', min: Math.max(2, Math.round(wf.length * 0.8)), to: '/train/review/go?kind=wf', rounds: wf.length > 10, ids: wf.map((i) => i.id) })
  const mcq = growthPoints(reviewMcq().filter((i) => isOpen(i.week)), at)
  // single questions by kind (all grammar topics together); texts and recordings — one entry per text inside their kind
  const kinds = new Map<string, { single: typeof mcq; sets: Map<string, typeof mcq> }>()
  for (const i of mcq) {
    const k = statKey(i.id)
    const label = typeLabel(k)
    const g = kinds.get(label) ?? { single: [] as typeof mcq, sets: new Map<string, typeof mcq>() }
    if (i.set) g.sets.set(i.set, [...(g.sets.get(i.set) ?? []), i]); else g.single.push(i)
    kinds.set(label, g)
  }
  for (const [label, g] of kinds) {
    const n = g.single.length + [...g.sets.values()].reduce((m, x) => m + x.length, 0)
    const first = g.single[0] ?? [...g.sets.values()][0][0]
    const k = statKey(first.id)
    const icon = k === 'en_listening' ? '🎧' : g.sets.size ? '📖' : k.startsWith('gap_') ? '🧠' : '✏️'
    const sets = [...g.sets.entries()].map(([key, xs]) => ({ key, title: xs[0].audio?.title || xs[0].passage?.title || key, n: xs.length, to: `/train/review/go?kind=set&set=${encodeURIComponent(key)}` }))
    const single = g.single.length ? `/train/review/go?kind=mcq&type=${encodeURIComponent(k.startsWith('grammar') ? 'grammar' : k)}` : undefined
    if (single && sets.length) sets.unshift({ key: `${label}-single`, title: 'Окремі питання', n: g.single.length, to: single })
    out.push({ key: label, icon, title: label, n, unit: 'питань', min: Math.max(2, Math.round(n * 1.5)), to: sets.length ? undefined : single, sets: sets.length ? sets : undefined, rounds: !sets.length && n > 10, ids: [...g.single, ...[...g.sets.values()].flat()].map((i) => i.id) })
  }
  if (p.theory.length) out.push({ key: 'theory', icon: '📘', title: 'Theory & secrets ↻ / ?', n: p.theory.length, unit: p.theory.length === 1 ? 'тема' : 'тем', min: p.theory.length * 5 })
  return out
}
