import { describe, it, expect } from 'vitest'
import { expectedValue, expectedValuePair, totalScore, scoreAnswers, sectionScore, round2 } from './scoring'
import { apply, blank, pace, dailyGoal, streak, LADDER } from './srs'
import { checkTyped, acceptedAnswers, BASE_COUNT, PACKS } from './words'
import { buildQueue, unlockedPacks } from './queue'
import { currentWeek, nextExam, getWeeks } from './program'
import { daysBetween, addDays } from './dates'
import baseline from '../content/baseline-results.json'

describe('scoring (brief §2–3)', () => {
  it('penalty maths table', () => {
    expect(expectedValue(0)).toBeCloseTo(0, 5)
    expect(round2(expectedValue(1))).toBe(0.11)
    expect(round2(expectedValue(2))).toBe(0.33)
    expect(round2(expectedValuePair(0, 0))).toBe(-0.25)
    expect(round2(expectedValuePair(1, 1))).toBe(-0.19)
    expect(round2(expectedValuePair(2, 2))).toBe(0)
  })
  it("Sasha's real results", () => {
    const en = baseline[0]
    expect(round2(totalScore({ correct: en.correct, wrong: en.wrong, skipped: en.skipped }))).toBe(3)
    expect(round2(totalScore({ correct: 14, wrong: 14, skipped: 26 }))).toBe(9.33)
    expect(round2(totalScore({ correct: 14, wrong: 19, skipped: 21 }))).toBe(7.67)
  })
  it('sections sum to totals', () => {
    const s = baseline[0].bySection as Record<string, number[]>
    const sum = Object.values(s).reduce((a, [c, w, k]) => [a[0] + c, a[1] + w, a[2] + k], [0, 0, 0])
    expect(sum).toEqual([10, 21, 29])
    const g = baseline[2].bySectionCombined as Record<string, number[]>
    const gs = Object.values(g).reduce((a, [c, w, k]) => [a[0] + c, a[1] + w, a[2] + k], [0, 0, 0])
    expect(gs).toEqual([28, 33, 47])
  })
  it('53–60 never penalised', () => {
    expect(sectionScore({ correct: 3, wrong: 5, skipped: 0 }, true)).toBe(3)
    const answers: Record<number, 'correct' | 'wrong'> = {}
    for (let q = 53; q <= 60; q++) answers[q] = 'wrong'
    expect(scoreAnswers('en', answers).score).toBe(0)
    answers[1] = 'wrong'
    expect(round2(scoreAnswers('en', answers).score)).toBe(-0.33)
  })
})

describe('spaced repetition', () => {
  const t = '2026-12-01'
  it('learned → ladder', () => {
    let p = apply(blank('s', 'w'), 'learned', t)
    expect(p.status).toBe('learned'); expect(p.due).toBe('2026-12-02')
    p = apply(p, 'review_ok', '2026-12-02'); expect(p.interval).toBe(LADDER[1]); expect(p.due).toBe('2026-12-05')
    p = apply(p, 'review_ok', '2026-12-05'); expect(p.interval).toBe(7)
    p = apply(p, 'review_fail', '2026-12-12'); expect(p.status).toBe('not_yet'); expect(p.lapses).toBe(1)
  })
  it('know removes from list', () => {
    expect(apply(blank('s', 'w'), 'know', t).status).toBe('known')
  })
  it('pace & goal', () => {
    expect(pace(240, '2026-12-01', '2027-01-29')).toBeCloseTo(240 / 60, 5)
    expect(dailyGoal(4)).toBe(4)
    expect(dailyGoal(1.2)).toBe(3)
  })
  it('streak', () => {
    const d = new Set(['2026-12-01', '2026-12-02', '2026-12-03'])
    expect(streak(d, '2026-12-03')).toBe(3)
    expect(streak(d, '2026-12-04')).toBe(3) // today not started yet
    expect(streak(d, '2026-12-05')).toBe(0)
  })
})

describe('words', () => {
  it('270 words in 8 packs with unique ids (W1–W2 30, W3–W8 35)', () => {
    expect(BASE_COUNT).toBe(270)
    const ids = PACKS.flatMap((p) => p.words.map((w) => w.id))
    expect(new Set(ids).size).toBe(270)
  })
  it('typed answers', () => {
    expect(checkTyped('Fulfilment ', 'fulfil → fulfilment')).toBe(true)
    expect(checkTyped('although', 'although / even though')).toBe(true)
    expect(checkTyped('even though', 'although / even though')).toBe(true)
    expect(checkTyped('on the point of', 'on the point of (-ing)')).toBe(true)
    expect(checkTyped('attribute', 'attribute (to)')).toBe(true)
    expect(checkTyped('pass on', 'pass out')).toBe(false)
    expect(acceptedAnswers('revolutionise')).toContain('revolutionize')
    expect(checkTyped('pass  out', 'pass out')).toBe(true)
  })
})

describe('program dates', () => {
  it('weeks are contiguous and dated', () => {
    const w = getWeeks('2027-02-15')
    for (let i = 1; i < w.length; i++) expect(daysBetween(w[i - 1].end, w[i].start)).toBe(1)
    expect(w[w.length - 1].end).toBe('2027-02-14')
  })
  it('current week', () => {
    expect(currentWeek('2026-11-30')).toBeNull()
    expect(currentWeek('2026-12-01')?.n).toBe(1)
    expect(currentWeek('2026-12-08')?.n).toBe(2)
    expect(currentWeek('2027-01-29')?.n).toBe(9)
    expect(currentWeek('2027-01-30')?.phase).toBe(2)
  })
  it('exam countdown switches to attempt 2', () => {
    expect(nextExam('2026-12-01', '2027-01-30', '2027-02-15')).toEqual({ n: 1, date: '2027-01-30', days: 60 })
    expect(nextExam('2027-01-31', '2027-01-30', '2027-02-15')?.n).toBe(2)
  })
  it('date helpers', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('daily queue', () => {
  const words = PACKS.flatMap((p) => p.words)
  it('only unlocked packs, limited by goal, reviews first', () => {
    expect(unlockedPacks(null)).toEqual([1])
    expect(unlockedPacks(3)).toEqual([1, 2, 3])
    const map = new Map([['p2-01', { ...blank('s', 'p2-01'), status: 'learned' as const, due: '2026-12-01', interval: 1 }]])
    const q = buildQueue({ set: 'today', words, map, today: '2026-12-01', weekN: 1, newLeftToday: 4 })
    expect(q[0].kind).toBe('review')
    expect(q.filter((x) => x.kind === 'new')).toHaveLength(4)
    expect(q.filter((x) => x.kind === 'new').every((x) => x.word.pack === 1)).toBe(true)
  })
})
