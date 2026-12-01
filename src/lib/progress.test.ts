import { describe, it, expect } from 'vitest'
import { planStatus, readiness, timeline, type ProgressInput } from './progress'
import { mcqByType } from './items'
import type { ItemAttempt } from './types'

const base = (today: string, attempts: ItemAttempt[] = []): ProgressInput => ({
  today, attempt1: '2027-01-30', attempt2: '2027-02-13', attempts, progress: new Map(), marks: new Map(), results: [],
})
const att = (item_id: string, correct: boolean, i: number): ItemAttempt => ({
  id: `a${i}`, student_id: 's', item_id, answer: '0', correct, skipped: false, eliminated: null, time_ms: 1000, context: 'drill',
  day: '2026-12-03', created_at: `2026-12-03T10:00:${String(i % 60).padStart(2, '0')}Z`, updated_at: '', deleted: false,
})

describe('progress', () => {
  it('timeline counts days to the exam', () => {
    const t = timeline('2026-12-02', '2027-01-30', '2027-02-13')
    expect(t.daysLeft).toBe(59)
    expect(t.dayN).toBe(2)
    expect(t.weeks[0].state).toBe('now')
  })
  it('plan: not started before the program, behind with nothing done late in week 1', () => {
    expect(planStatus(base('2026-11-20')).status).toBe('notStarted')
    const p = planStatus(base('2026-12-06'))
    expect(p.status).toBe('behind')
    expect(p.behindBy).toBeGreaterThan(10)
  })
  it('readiness starts at the diagnostic and grows with good practice', () => {
    const r0 = readiness(base('2026-12-03'), 'gap')
    expect(r0.estimate).toBeCloseTo(r0.types.reduce((s, t) => s + t.weight * t.prior, 0) / 54, 5)
    const odd = mcqByType('gap_odd_part').slice(0, 15)
    const r1 = readiness(base('2026-12-03', odd.map((i, k) => att(i.id, true, k))), 'gap')
    expect(r1.estimate).toBeGreaterThan(r0.estimate)
    expect(r1.types.find((t) => t.id === 'gap_odd_part')!.est).toBeCloseTo(1, 5)
  })
})
