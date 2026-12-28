import { test, expect } from 'vitest'
import { DICT } from './dictionary'
import { MATH_WORDS, mathWordsToday } from './mathWords'
test('GAP maths words: 2 a day from week 5, GAP students only', () => {
  const ids = DICT.map((d) => d.id); expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]); expect(MATH_WORDS.length).toBeGreaterThan(40)
  expect(mathWordsToday(new Map(), '2026-12-28', '2027-02-15', 'both').length).toBe(0)
  expect(mathWordsToday(new Map(), '2026-12-29', '2027-02-15', 'both').map((d) => d.en)).toEqual(['sum', 'difference'])
  expect(mathWordsToday(new Map(), '2026-12-29', '2027-02-15', 'en').length).toBe(0)
})

import { perDayOf } from './dailyWords'
import { planOf } from './wordPlan'
test('test-language focus: 3 a day from week 5, packs 5–8 rebuilt (21 words, no repeats)', () => {
  const s = { attempt2: '2027-02-15', rules: ['info:{"done":true,"tests":"both","wordFocus":5}'] } as never
  expect(perDayOf(s, '2026-12-28')).toBe(5)
  expect(perDayOf(s, '2026-12-29')).toBe(3)
  const packs = planOf(s).packs
  const later = packs.filter((p) => p.week >= 5)
  expect(later.every((p) => p.words.length === 21)).toBe(true)
  const ens = later.flatMap((p) => p.words.map((w) => w.en))
  expect(new Set(ens).size).toBe(ens.length)
  expect(packs.find((p) => p.week === 4)!.words.length).toBe(35)
})
