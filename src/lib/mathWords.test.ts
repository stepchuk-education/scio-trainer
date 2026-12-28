import { test, expect } from 'vitest'
import { DICT } from './dictionary'
import { MATH_WORDS, mathWordsToday } from './mathWords'
test('GAP maths words: 2 a day from week 5, GAP students only', () => {
  const ids = DICT.map((d) => d.id); expect(ids.filter((x, i) => ids.indexOf(x) !== i)).toEqual([]); expect(MATH_WORDS.length).toBeGreaterThan(40)
  expect(mathWordsToday(new Map(), '2026-12-28', '2027-02-15', 'both').length).toBe(0)
  expect(mathWordsToday(new Map(), '2026-12-29', '2027-02-15', 'both').map((d) => d.en)).toEqual(['sum', 'difference'])
  expect(mathWordsToday(new Map(), '2026-12-29', '2027-02-15', 'en').length).toBe(0)
})
