import type { StudentSettings } from './types'

/* The student's questionnaire (filled once at the start). Kept in student_settings.rules as one
   tagged entry, like the notes, so it syncs and the teacher sees it without a new table. */

export type WorkMode = 'self' | 'teacher'
export type Tests = 'en' | 'gap' | 'both'
export interface StudentInfo {
  done: boolean
  /** how the app addresses her/him in Ukrainian: «вивчила» / «вивчив» */
  address?: 'she' | 'he'
  tests?: Tests
  /** false = the exam date is not known yet */
  dateKnown?: boolean
  /** how many SCIO attempts she plans: 1 or 2 (missing = 2, as at the start) */
  attempts?: 1 | 2
  mode?: WorkMode
  /** has she taken SCIO before: no / yes, results entered / yes, will add later */
  prev?: 'no' | 'added' | 'later'
  comment?: string
  /** the teacher's own note about the student (not shown to the student) */
  teacherNote?: string
  at?: string
  /** word plan: v1 = the original fixed packs, v2 = themed packs from the word base (missing = by date) */
  wordPlan?: 'v1' | 'v2'
  /** new words a day she chose: 5 (default), 10 or 15 */
  wordsPerDay?: 5 | 10 | 15
  /** the teacher's choice: from this programme week the packs focus on the language of the test, 3 new words a day (lib/wordFocus) */
  wordFocus?: number
}

const PREFIX = 'info:'
export const isInfo = (x: string) => typeof x === 'string' && x.startsWith(PREFIX)
/** tagged entries live after the three rules: note: (her notes), info: (questionnaire),
    help: (teacher: “worked on in a lesson”), todo: (teacher: a task moved to a day / recommended next) */
const TAGS = ['note:', PREFIX, 'help:', 'todo:']
export const isTagged = (x: string) => typeof x === 'string' && TAGS.some((t) => x.startsWith(t))

/** Read the JSON entries of one tag. */
export function readTag<T>(s: StudentSettings, tag: string): T[] {
  return (s.rules ?? []).filter((x) => typeof x === 'string' && x.startsWith(tag)).flatMap((x) => { try { return [JSON.parse(x.slice(tag.length)) as T] } catch { return [] } })
}
/** Replace the entries of one tag, keep everything else (the rules and the other tags). */
export function withTag<T>(s: StudentSettings, tag: string, items: T[]): StudentSettings {
  const rules = (s.rules ?? []).filter((x) => !isTagged(x))
  while (rules.length < 3) rules.push('')
  const others = (s.rules ?? []).filter((x) => isTagged(x) && !x.startsWith(tag))
  return { ...s, rules: [...rules.slice(0, 3), ...others, ...items.map((i) => tag + JSON.stringify(i))] }
}

export function readInfo(s: StudentSettings): StudentInfo | null {
  const raw = (s.rules ?? []).find(isInfo)
  if (!raw) return null
  try { return JSON.parse(raw.slice(PREFIX.length)) as StudentInfo } catch { return null }
}

export function withInfo(s: StudentSettings, info: StudentInfo): StudentSettings {
  const rules = (s.rules ?? []).filter((x) => !isTagged(x))
  while (rules.length < 3) rules.push('')
  const tagged = (s.rules ?? []).filter((x) => isTagged(x) && !isInfo(x))
  return { ...s, rules: [...rules.slice(0, 3), ...tagged, PREFIX + JSON.stringify(info)] }
}

export const MODE_UA: Record<WorkMode, string> = { self: 'Самостійно', teacher: 'З викладачем' }
export const TESTS_UA: Record<Tests, string> = { en: 'English', gap: 'GAP', both: 'English + GAP' }

/** What the app shows about the exam: the real date(s) from the questionnaire. */
export function examPlan(s: StudentSettings) {
  const i = readInfo(s)
  return { attempts: (i?.attempts ?? 2) as 1 | 2, dateKnown: i?.dateKnown !== false }
}
