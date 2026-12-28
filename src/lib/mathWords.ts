import { DICT, type DictEntry } from './dictionary'
import { getWeeks } from './program'
import { daysBetween } from './dates'
import type { WordProgress } from './types'
import { readInfo, type Tests } from './info'

/* GAP maths words: the English of the maths tasks, a little every day from programme week 5 —
   2 new words a day alongside the week's words (the most needed first). Words she already has are skipped. */

export const MATH_PER_DAY = 2
export const MATH_FROM_WEEK = 5
const ORDER = [
  'sum', 'difference', 'product', 'total', 'average', 'percentage', 'per', 'fraction', 'ratio', 'twice', 'half',
  'more than', 'at least', 'at most', 'exceed', 'increase', 'decrease', 'even number', 'odd', 'prime number', 'multiple',
  'divisible', 'remainder', 'digit', 'integer', 'consecutive', 'equation', 'value', 'quantity', 'square root', 'squared',
  'area', 'perimeter', 'length', 'width', 'height', 'angle', 'volume', 'rate', 'probability', 'discount', 'axis',
  'respectively', 'approximately', 'sufficient', 'sequence', 'quotient', 'decimal', 'proportion', 'diameter', 'radius',
]
const byEn = new Map(DICT.map((d) => [d.en.toLowerCase(), d]))
export const MATH_WORDS: DictEntry[] = ORDER.map((en) => byEn.get(en)).filter((d): d is DictEntry => !!d)

/** Does she get the GAP maths words (every student who takes GAP)? */
export const mathsOn = (s: { rules?: unknown } | null | undefined) => (s ? readInfo(s as never)?.tests : null) !== 'en'

/** Today's new maths words for her cards (0–2): from week 5, only for students who take GAP. */
export function mathWordsToday(map: Map<string, WordProgress>, today: string, attempt2: string, tests: Tests | null | undefined): DictEntry[] {
  if (tests === 'en') return []
  const start = getWeeks(attempt2).find((w) => w.n === MATH_FROM_WEEK)?.start
  if (!start || today < start) return []
  const allowed = MATH_PER_DAY * (daysBetween(start, today) + 1)
  // words she knew already do not use up the day
  const started = MATH_WORDS.filter((d) => map.has(d.id) && map.get(d.id)!.status !== 'known').length
  const room = Math.min(MATH_PER_DAY, allowed - started)
  return room > 0 ? MATH_WORDS.filter((d) => !map.has(d.id)).slice(0, room) : []
}
