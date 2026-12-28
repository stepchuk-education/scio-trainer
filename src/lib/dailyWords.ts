import type { ReviewLog, StudentSettings, WordProgress } from './types'
import { newWordsOn } from './stats'
import { readInfo } from './info'
import { daysBetween } from './dates'
import { WORDS_DEADLINE, currentWeek } from './program'
import { isoDay } from './dates'
import { FOCUS_PER_DAY } from './wordFocus'

/* New words come in small daily portions instead of a whole pack at once.
   The student chooses her pace: 5, 10 or 15 new words a day, and may change it any time.
   On a given day she may also take “+5 more” — up to 15 a day in all — then “that's all for today”.
   When the week's pack has no new words left, the rest comes from the word base. Reviews are not limited.
   Extra portions are kept on the device. */

export const DAILY_NEW = 5
export const EXTRA_STEP = 5
export const MAX_DAY = 15
export const PACES = [5, 10, 15] as const
export type Pace = (typeof PACES)[number]

/** Her chosen pace (new words a day). */
export function perDayOf(s: StudentSettings | null | undefined, today: string = isoDay()): number {
  // the test-language focus (lib/wordFocus): 3 new words a day from its week (+ 2 GAP maths words, counted apart)
  const f = s ? readInfo(s)?.wordFocus : undefined
  if (f && s && (currentWeek(today, s.attempt2)?.n ?? 0) >= f) return FOCUS_PER_DAY
  const v = s ? readInfo(s)?.wordsPerDay : undefined
  return v === 10 || v === 15 ? v : 5
}

const key = (sid: string, day: string) => `scio.extraWords.${sid}.${day}`
const cap = (perDay: number) => Math.max(0, MAX_DAY - perDay)

export function getExtra(sid: string, day: string, perDay: number = DAILY_NEW): number {
  try { return Math.min(cap(perDay), Number(localStorage.getItem(key(sid, day)) ?? 0) || 0) } catch { return 0 }
}

export function addExtra(sid: string, day: string, perDay: number = DAILY_NEW): number {
  const v = Math.min(cap(perDay), getExtra(sid, day, perDay) + EXTRA_STEP)
  try { localStorage.setItem(key(sid, day), String(v)) } catch { /* ignore */ }
  return v
}

/** Today's portion of new words: allowance, how many done, how many left, and whether “+5” is still possible. */
export function dailyPortion(sid: string, day: string, logs: ReviewLog[], perDay: number = DAILY_NEW) {
  const extra = getExtra(sid, day, perDay)
  const allowance = perDay + extra
  // only the words she learned use up the day: “I knew it” brings another new word
  const done = new Set(logs.filter((l) => l.day === day && l.action === 'learned').map((l) => l.word_id)).size
  return { allowance, done, left: Math.max(0, allowance - done), canAddMore: allowance < MAX_DAY, extra }
}

/** The words goal: what she has learned + her pace × the days left until the end of the word programme.
    Change the pace and the goal changes; take “+5” and she is simply ahead. Words she already knew do not count. */
export function wordsGoal(map: Map<string, WordProgress>, logs: ReviewLog[], today: string, perDay: number, deadline: string = WORDS_DEADLINE) {
  let learned = 0, known = 0, notYet = 0
  for (const p of map.values()) { if (p.status === 'learned') learned++; else if (p.status === 'known') known++; else if (p.status === 'not_yet') notYet++ }
  const learnedToday = new Set(logs.filter((l) => l.day === today && l.action === 'learned').map((l) => l.word_id)).size
  const daysLeft = today > deadline ? 0 : daysBetween(today, deadline) + 1
  const goal = Math.max(learned, learned - learnedToday + perDay * daysLeft)
  return { goal, learned, known, notYet, daysLeft }
}
