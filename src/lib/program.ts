import raw from '../content/program.json'
import { addDays, daysBetween } from './dates'

export interface Bi { en: string; ua: string }
export interface Week {
  n: number
  phase: 1 | 2
  start: string
  end: string
  label?: Bi
  grammar: Bi
  wordBuilding: Bi
  engSkill: Bi
  gapSkill: Bi
  homework: { pack: number | null; listening: number; reading: number; gapTexts: number; wordBuilding: number; note?: Bi }
  checkpoint: Bi & { mock?: 'en' | 'gap' | 'both'; exam?: 1 | 2; link?: string }
}

export const ATTEMPT1 = raw.attempt1
export const ATTEMPT2_DEFAULT = raw.attempt2Default
export const WORDS_DEADLINE = raw.wordsDeadline

export function getWeeks(attempt2: string = ATTEMPT2_DEFAULT): Week[] {
  return (raw.weeks as unknown as Week[]).map((w) => ({ ...w, end: w.end ?? addDays(attempt2, -1) }))
}

export function currentWeek(today: string, attempt2?: string): Week | null {
  const weeks = getWeeks(attempt2)
  return weeks.find((w) => today >= w.start && today <= w.end) ?? null
}

export function weekTitle(w: Week, lang: 'en' | 'ua'): string {
  if (w.label) return w.label[lang]
  return lang === 'en' ? `Week ${w.n}` : `Тиждень ${w.n}`
}

/** Next exam on/after today, with days left. */
export function nextExam(today: string, attempt1: string, attempt2: string): { n: 1 | 2; date: string; days: number } | null {
  if (today <= attempt1) return { n: 1, date: attempt1, days: daysBetween(today, attempt1) }
  if (today <= attempt2) return { n: 2, date: attempt2, days: daysBetween(today, attempt2) }
  return null
}

export function programProgress(today: string, attempt2?: string): number {
  const weeks = getWeeks(attempt2)
  const start = weeks[0].start
  const end = weeks[weeks.length - 1].end
  const total = daysBetween(start, end) + 1
  const done = Math.min(total, Math.max(0, daysBetween(start, today) + 1))
  return done / total
}
