import { withRetiredCredit } from './retired'
import { mcqByType, type McqItem } from './items'
import { TASK_TYPES, type Exam } from './taskTypes'
import { latestByItem } from './practice'
import type { ItemAttempt } from './types'

/* Sections = what the student sees as one trainer (“Listening”, “Reading”, “Odd part of text”).
   A section has one or two shelves (Long / Short); a shelf holds units: a text / recording (a set of
   questions) or a single task. Units open week by week, so a section shows what is already there
   and what is coming (blurred, with a date). */

export interface Shelf { key: string; label: string; type: string; sets: boolean }
export interface Section { id: string; exam: Exam; range: string; title: string; shelves: Shelf[] }

export interface Unit {
  key: string
  week: number
  title: string
  items: McqItem[]
  /** link that starts exactly this unit */
  to: string
}

const EN: Section[] = [
  { id: 'listening', exam: 'en', range: 'Q1–12', title: 'Listening', shelves: [
    { key: 'long', label: 'Long recordings', type: 'en_listening', sets: true },
    { key: 'short', label: 'Short recordings', type: 'en_listening', sets: false },
  ] },
  { id: 'reading', exam: 'en', range: 'Q13–27', title: 'Reading', shelves: [
    { key: 'long', label: 'Long text', type: 'en_long_text', sets: true },
    { key: 'short', label: 'Short texts', type: 'en_short_texts', sets: false },
  ] },
  { id: 'gaptext', exam: 'en', range: 'Q28–43', title: 'Gap text', shelves: [{ key: 'all', label: 'Texts', type: 'en_gap_text', sets: true }] },
  { id: 'sentencegap', exam: 'en', range: 'Q44–52', title: 'Sentence gap', shelves: [{ key: 'all', label: 'Tasks', type: 'en_sentence_gap', sets: false }] },
]

const GAP: Section[] = TASK_TYPES.filter((t) => t.exam === 'gap').map((t) => ({
  id: t.id, exam: 'gap' as const, range: `Q${t.range[0]}–${t.range[1]}`, title: t.en,
  shelves: [{ key: 'all', label: 'Tasks', type: t.id, sets: mcqByType(t.id).some((i) => !!i.set) }],
}))

export const SECTIONS: Section[] = [...EN, ...GAP]
export const sectionById = (id: string) => SECTIONS.find((s) => s.id === id)
export const sectionOfType = (type: string) => SECTIONS.find((s) => s.shelves.some((x) => x.type === type))

/** Units of a shelf: one per text (set); single tasks are grouped by week into one unit. */
export function shelfUnits(sh: Shelf): Unit[] {
  const items = mcqByType(sh.type).filter((i) => (sh.sets ? !!i.set : !i.set))
  if (sh.sets) {
    const by = new Map<string, McqItem[]>()
    for (const i of items) by.set(i.set!, [...(by.get(i.set!) ?? []), i])
    return [...by.entries()].map(([key, xs]) => ({
      key, week: Math.min(...xs.map((x) => x.week)), items: xs,
      title: xs[0].passage?.title || xs[0].audio?.title || key,
      to: `/train/drill/${sh.type}?set=${encodeURIComponent(key)}`,
    })).sort((a, b) => a.week - b.week)
  }
  const byWeek = new Map<number, McqItem[]>()
  for (const i of items) byWeek.set(i.week, [...(byWeek.get(i.week) ?? []), i])
  return [...byWeek.entries()].sort((a, b) => a[0] - b[0]).map(([week, xs]) => ({
    key: `${sh.type}-w${week}`, week, items: xs, title: sh.label,
    to: `/train/drill/${sh.type}?week=${week}`,
  }))
}

export const sectionItems = (s: Section) => s.shelves.flatMap((sh) => mcqByType(sh.type).filter((i) => (sh.sets ? !!i.set : !i.set)))
export const sectionWeek = (s: Section) => Math.min(...sectionItems(s).map((i) => i.week), 99)

/** How many texts / recordings / tasks a section holds, and how many are open. Single tasks count one each. */
export function sectionCounts(s: Section, isOpen: (w: number) => boolean) {
  let all = 0, open = 0
  for (const sh of s.shelves) for (const u of shelfUnits(sh)) {
    const n = sh.sets ? 1 : u.items.length
    all += n
    if (isOpen(u.week)) open += n
  }
  return { all, open }
}

export type UnitState = 'new' | 'doing' | 'done'
/** new = not started · doing = started or has mistakes · done = every question answered correctly */
export function unitState(u: Unit, attempts: ItemAttempt[] | Map<string, ItemAttempt>): { state: UnitState; correct: number } {
  const last = attempts instanceof Map ? attempts : latestByItem(withRetiredCredit(attempts))
  const seen = u.items.filter((i) => last.has(i.id))
  const correct = seen.filter((i) => last.get(i.id)!.correct).length
  return { state: !seen.length ? 'new' : correct === u.items.length ? 'done' : 'doing', correct }
}

/** The unit to start next: the first open one not finished, current week first. */
export function nextUnit(s: Section, attempts: ItemAttempt[], isOpen: (w: number) => boolean): Unit | null {
  const last = latestByItem(withRetiredCredit(attempts))
  const units = s.shelves.flatMap((sh) => shelfUnits(sh)).filter((u) => isOpen(u.week))
  return units.find((u) => unitState(u, last).state === 'new') ?? units.find((u) => unitState(u, last).state === 'doing') ?? units[0] ?? null
}
