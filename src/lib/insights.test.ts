import { test, expect } from 'vitest'
import { insights } from './insights'

test('“worked on in a lesson”: words that do not stick come back only if she forgets them again after the lesson', () => {
  const progress = [{ word_id: 'p4-01', lapses: 3 }, { word_id: 'p4-02', lapses: 2 }] as never
  const old = [{ word_id: 'p4-01', day: '2026-12-27', action: 'review_fail', created_at: '2026-12-27T10:00:00Z' }]
  const inp = (logs: unknown[]) => ({ attempts: [], logs, progress, marks: [], custom: [] }) as never
  expect(insights(inp(old)).some((x) => x.id === 'words-sticky')).toBe(true)
  expect(insights(inp(old), undefined, '2026-12-28').some((x) => x.id === 'words-sticky')).toBe(false)
  const again = [...old, { word_id: 'p4-02', day: '2026-12-29', action: 'review_fail', created_at: '2026-12-29T10:00:00Z' }]
  const s = insights(inp(again), undefined, '2026-12-28').find((x) => x.id === 'words-sticky')
  expect(s?.title).toContain('1')
})
