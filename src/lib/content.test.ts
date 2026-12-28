import { gapSignal } from './gapSignal'
import { describe, it, expect } from 'vitest'
import { WF_ITEMS, WF_GROUPS, SORTER_WORDS } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { GAP_ITEMS } from '../content/gap'
import { MCQ_ITEMS, statKey } from './items'
import { checkWf } from '../pages/student/train/WfTrainer'
import { pickSet, growthPoints } from './practice'
import type { ItemAttempt } from './types'

describe('word formation content', () => {
  it('unique ids, one gap, valid affix', () => {
    expect(new Set(WF_ITEMS.map((w) => w.id)).size).toBe(WF_ITEMS.length)
    for (const w of WF_ITEMS) {
      expect(w.sentence.split('___').length, w.id).toBe(2)
      expect(w.answers.length, w.id).toBeGreaterThan(0)
      expect(w.base, w.id).toBe(w.base.toUpperCase())
      expect(w.explain.length, w.id).toBeGreaterThan(5)
      if (w.affix) {
        if (WF_GROUPS[w.group].affixes.length) expect(WF_GROUPS[w.group].affixes, w.id).toContain(w.affix)
        if (w.affix.endsWith('-')) expect(w.answers.some((a) => a.toLowerCase().startsWith(w.affix!.slice(0, -1))), w.id).toBe(true)
        else { const suf = w.affix.slice(1).replace(/^at/, ''); expect(w.answers.some((a) => a.toLowerCase().endsWith(suf) || a.toLowerCase().endsWith(suf + 's')), `${w.id} ${w.affix}`).toBe(true) }
      }
    }
  })
  it('weekly norms are covered (20 / 25 / 25 / 20 …)', () => {
    for (const g of ['verb', 'mixed', 'spelling', 'real'] as const) expect(WF_ITEMS.filter((w) => w.group === g).length, g).toBeGreaterThanOrEqual(25)
    expect(WF_ITEMS.length).toBeGreaterThanOrEqual(180)
    expect(WF_ITEMS.filter((w) => w.group === 'noun').length).toBeGreaterThanOrEqual(20)
    expect(WF_ITEMS.filter((w) => w.group === 'adj').length).toBeGreaterThanOrEqual(25)
    expect(WF_ITEMS.filter((w) => w.group === 'neg').length).toBeGreaterThanOrEqual(25)
  })
  it('answer checking', () => {
    const f = WF_ITEMS.find((w) => w.base === 'FULFIL')!
    expect(checkWf('Fulfilment', f)).toBe(true)
    expect(checkWf('fulfillment', f)).toBe(true)
    expect(checkWf('fullfilment', f)).toBe(false)
    expect(checkWf('', f)).toBe(false)
  })
  it('sorter words unique', () => {
    expect(new Set(SORTER_WORDS.map(([w]) => w)).size).toBe(SORTER_WORDS.length)
  })
})

describe('multiple-choice content', () => {
  it('unique ids, 4 distinct options, valid key', () => {
    expect(new Set(MCQ_ITEMS.map((i) => i.id)).size).toBe(MCQ_ITEMS.length)
    for (const i of MCQ_ITEMS) {
      expect(i.options).toHaveLength(4)
      expect(new Set(i.options).size, i.id).toBe(4)
      expect([0, 1, 2, 3], i.id).toContain(i.answer)
      expect(i.explain.length, i.id).toBeGreaterThan(5)
      if (i.passage?.parts) expect(i.passage.parts, i.id).toHaveLength(4)
      else if (i.gap) expect(i.passage?.text?.includes(`(${i.gap}) ___`), i.id).toBe(true)
      else if (i.type === 'grammar' || i.type === 'gap_sentence_completion') expect(i.stem.includes('___'), i.id).toBe(true)
    }
  })
  it('answer positions are not all the same letter', () => {
    for (const set of [...GRAMMAR.map((g) => g.items), GAP_ITEMS]) {
      expect(new Set(set.map((i) => i.answer)).size).toBeGreaterThan(1)
    }
  })
  it('gap texts: 8 gaps each, every marker has an item', () => {
    const sets = new Map<string, typeof MCQ_ITEMS>()
    for (const i of MCQ_ITEMS.filter((x) => x.type === 'en_gap_text')) sets.set(i.set!, [...(sets.get(i.set!) ?? []), i])
    expect(sets.size).toBeGreaterThanOrEqual(15)
    for (const [id, items] of sets) {
      const markers = items[0].passage!.text!.match(/\(\d+\) ___/g) ?? []
      expect(markers.length, id).toBe(items.length)
    }
  })
  it('reading: 21 texts in total', () => {
    const short = MCQ_ITEMS.filter((i) => i.type === 'en_short_texts').length
    const long = new Set(MCQ_ITEMS.filter((i) => i.type === 'en_long_text').map((i) => i.set)).size
    expect(short + long).toBeGreaterThanOrEqual(21)
  })
  it('stat keys', () => {
    expect(statKey('wf1-01')).toBe('en_word_formation')
    expect(statKey('gap-sc-01')).toBe('gap_sentence_completion')
    expect(statKey('g-tense-map-01')).toBe('grammar:tense-map')
  })
})

describe('practice selection', () => {
  const at = (item_id: string, correct: boolean, t: string): ItemAttempt => ({ id: t, student_id: 's', item_id, answer: '', correct, skipped: false, eliminated: 1, time_ms: 0, context: 'wf', day: t.slice(0, 10), created_at: t, updated_at: t, deleted: false })
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }]
  it('fresh first, then wrong, then oldest correct', () => {
    const atts = [at('a', true, '2026-12-01T10'), at('b', false, '2026-12-01T11'), at('c', true, '2026-12-01T09')]
    const set = pickSet(items, atts, 4).map((x) => x.id)
    expect(set).toEqual(['d', 'b', 'c', 'a'])
  })
  it('growth points use the latest attempt', () => {
    const atts = [at('a', false, '2026-12-01T10'), at('a', true, '2026-12-02T10'), at('b', false, '2026-12-02T10')]
    expect(growthPoints(items, atts).map((x) => x.id)).toEqual(['b'])
  })
})

import { SEALED_GAP_MOCK } from './items'
import { TASK_TYPES } from './taskTypes'
import { buildMock } from './mock'

describe('sealed GAP mock', () => {
  it('54 items in the real section order, hidden from drills', () => {
    expect(SEALED_GAP_MOCK).toHaveLength(54)
    SEALED_GAP_MOCK.forEach((it, k) => {
      const t = TASK_TYPES.find((x) => x.id === it.type)!
      expect(k + 1 >= t.range[0] && k + 1 <= t.range[1], `${it.id} at ${k + 1} is ${it.type}`).toBe(true)
    })
    const drillIds = new Set(MCQ_ITEMS.map((i) => i.id))
    expect(SEALED_GAP_MOCK.some((i) => drillIds.has(i.id))).toBe(false)
    expect(new Set(SEALED_GAP_MOCK.map((i) => i.id)).size).toBe(54)
    const dist = [0, 0, 0, 0]; SEALED_GAP_MOCK.forEach((i) => dist[i.answer]++)
    expect(Math.min(...dist)).toBeGreaterThanOrEqual(8)
  })
  it('first GAP mock uses the sealed set; there is never a mock from the practice bank', () => {
    const first = buildMock('gap', [])!
    expect(first.map((q) => q.id)).toEqual(SEALED_GAP_MOCK.map((i) => i.id))
    const used = [{ id: 'x', student_id: 's', item_id: SEALED_GAP_MOCK[0].id, answer: '', correct: true, skipped: false, eliminated: 0, time_ms: 0, context: 'mock' as const, day: '2027-01-15', created_at: '', updated_at: '', deleted: false }]
    expect(buildMock('gap', used, (w) => w <= 7)).toBeNull()
    expect(buildMock('gap', used)![0].id).toBe('gm2-01')
  })
})

import { SEALED_EN_MOCK, SEALED_EN_MOCK_WF } from './items'
import { buildMock as buildMockEn } from './mock'
describe('sealed English mock 1', () => {
  it('has 60 items in the real order, never used in drills, keys spread', () => {
    expect(SEALED_EN_MOCK).toHaveLength(52)
    expect(SEALED_EN_MOCK_WF).toHaveLength(8)
    const order = ['en_listening', 'en_long_text', 'en_short_texts', 'en_gap_text', 'en_sentence_gap']
    const counts = order.map((t) => SEALED_EN_MOCK.filter((i) => i.type === t).length)
    expect(counts).toEqual([12, 11, 4, 16, 9])
    const types = SEALED_EN_MOCK.map((i) => order.indexOf(i.type))
    expect([...types].sort((a, b) => a - b)).toEqual(types)
    const drill = new Set(MCQ_ITEMS.map((i) => i.id))
    expect(SEALED_EN_MOCK.some((i) => drill.has(i.id))).toBe(false)
    expect(new Set(SEALED_EN_MOCK.map((i) => i.id)).size).toBe(52)
    SEALED_EN_MOCK.forEach((i) => { expect(i.options).toHaveLength(4); expect(i.answer).toBeGreaterThanOrEqual(0); expect(i.answer).toBeLessThan(4) })
    const dist = [0, 0, 0, 0]; SEALED_EN_MOCK.forEach((i) => dist[i.answer]++)
    expect(Math.min(...dist)).toBeGreaterThanOrEqual(7)
    const qs = buildMockEn('en', [])!
    expect(qs).toHaveLength(60)
    expect(qs[59]).toMatchObject({ n: 60, kind: 'wf' })
  })
})

import { SEALED_EN_MOCK_2, SEALED_EN_MOCK_2_WF } from './items'
import { nextMock, SEALED_SETS, mockQuestions } from './mock'
describe('sealed English mock 2', () => {
  it('60 new items in the real order, not in drills or mock 1', () => {
    expect(SEALED_EN_MOCK_2).toHaveLength(52)
    expect(SEALED_EN_MOCK_2_WF).toHaveLength(8)
    const order = ['en_listening', 'en_long_text', 'en_short_texts', 'en_gap_text', 'en_sentence_gap']
    expect(order.map((t) => SEALED_EN_MOCK_2.filter((i) => i.type === t).length)).toEqual([12, 11, 4, 16, 9])
    const other = new Set([...MCQ_ITEMS, ...SEALED_EN_MOCK].map((i) => i.id))
    expect(SEALED_EN_MOCK_2.some((i) => other.has(i.id))).toBe(false)
    const dist = [0, 0, 0, 0]; SEALED_EN_MOCK_2.forEach((i) => dist[i.answer]++)
    expect(Math.min(...dist)).toBeGreaterThanOrEqual(7)
  })
  it('mock 2 comes after mock 1 and only from week 7', () => {
    const en1 = SEALED_SETS.find((x) => x.id === 'en-1')!
    const used = mockQuestions(en1).slice(0, 1).map((q) => ({ id: 'x', student_id: 's', item_id: q.id, answer: '', correct: true, skipped: false, eliminated: 0, time_ms: 0, context: 'mock' as const, day: '2026-12-10', created_at: '', updated_at: '', deleted: false }))
    expect(nextMock('en', used, (w) => w <= 3)).toMatchObject({ set: null, done: 1, nextWeek: 7 })
    expect(nextMock('en', used, (w) => w <= 7).set?.id).toBe('en-2')
  })
})

import { SEALED_GAP_MOCK_2 } from './items'
describe('sealed GAP mock 2', () => {
  it('54 new items in the real section order, not in drills or GAP mock 1', () => {
    expect(SEALED_GAP_MOCK_2).toHaveLength(54)
    SEALED_GAP_MOCK_2.forEach((it, k) => {
      const t = TASK_TYPES.find((x) => x.id === it.type)!
      expect(k + 1 >= t.range[0] && k + 1 <= t.range[1], `${it.id} at ${k + 1} is ${it.type}`).toBe(true)
    })
    const other = new Set([...MCQ_ITEMS, ...SEALED_GAP_MOCK].map((i) => i.id))
    expect(SEALED_GAP_MOCK_2.some((i) => other.has(i.id))).toBe(false)
    const dist = [0, 0, 0, 0]; SEALED_GAP_MOCK_2.forEach((i) => dist[i.answer]++)
    expect(Math.min(...dist)).toBeGreaterThanOrEqual(10)
  })
  it('the logic puzzle answers match an exhaustive search', () => {
    const P = ['P', 'Q', 'R', 'S', 'T']
    const perms = (a: number[]): number[][] => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]))
    const sols = perms([0, 1, 2, 3, 4]).map((p) => Object.fromEntries(P.map((k, i) => [k, p[i]]))).filter((d) => d.Q === d.R + 1 && d.S !== 0 && d.S !== 4 && d.T < d.P && d.P !== 2)
    expect(sols).toHaveLength(5)
    expect(sols.every((d) => d.Q !== 0)).toBe(true)
    expect(new Set(sols.filter((d) => d.S === 1).map((d) => Object.keys(d).find((k) => d[k] === 2)))).toEqual(new Set(['R']))
    expect(sols.some((d) => d.P === 3)).toBe(false)
    expect(new Set(sols.filter((d) => d.R === 0).map((d) => d.T))).toEqual(new Set([2, 3]))
  })
  it('GAP mock 2 comes after mock 1 and only from week 8', () => {
    const g1 = SEALED_SETS.find((x) => x.id === 'gap-1')!
    const used = mockQuestions(g1).slice(0, 1).map((q) => ({ id: 'x', student_id: 's', item_id: q.id, answer: '', correct: true, skipped: false, eliminated: 0, time_ms: 0, context: 'mock' as const, day: '2027-01-05', created_at: '', updated_at: '', deleted: false }))
    expect(nextMock('gap', used, (w) => w <= 7)).toMatchObject({ set: null, done: 1, nextWeek: 8 })
    expect(nextMock('gap', used, (w) => w <= 8).set?.id).toBe('gap-2')
  })
})

import { preparation, mockRows } from './readiness'
describe('preparation', () => {
  it('weights add up to 100 and an empty start is 0%', () => {
    const p = preparation({ today: '2026-12-10', attempt1: '2027-01-30', attempt2: '2027-02-15', attempts: [], progress: new Map(), marks: new Map(), results: [] })
    expect(p.parts.reduce((m, x) => m + x.weight, 0)).toBe(100)
    expect(p.total).toBe(0)
  })
  it('a PDF test without listening is scored out of 48', () => {
    const r = { id: 'r', student_id: 's', exam: 'en' as const, kind: 'mock' as const, date: '2026-12-20', correct: 30, wrong: 6, skipped: 12, wf_filled: null, score: 28, percentile: null, by_section: null, note: 'PDF · NSZ · без аудіювання (з 48) · x', updated_at: '', deleted: false }
    const [row] = mockRows([r])
    expect(row.max).toBe(48)
    expect(Math.round(row.pct * 100)).toBe(58)
  })
})

import { WORKOUT } from '../content/workout'
import { BASE_WORDS } from './words'
describe('word workout content', () => {
  it('every programme word has a workout entry with a gap', () => {
    for (const w of BASE_WORDS) {
      const e = WORKOUT[w.id]
      expect(e, w.id).toBeTruthy()
      expect(e.gap.split('___').length, w.id).toBe(2)
      expect(e.ans.length, w.id).toBeGreaterThan(0)
    }
  })
})

import { studentStatus } from './status'
describe('student status', () => {
  const ws = (total: number, expectedYesterday: number) => ({ total, expectedYesterday } as unknown as import('./weekScore').WeekScore)
  const T = '2026-12-10'
  it('a morning before practice is not behind when yesterday was on plan', () => {
    expect(studentStatus({ ws: ws(30, 35), lastActive: '2026-12-09T20:00:00Z', today: T, missed: 0 }).key).toBe('ok')
  })
  it('grey for a little behind, orange for far behind or 3 quiet days', () => {
    expect(studentStatus({ ws: ws(20, 40), lastActive: '2026-12-09', today: T, missed: 0 }).key).toBe('slight')
    expect(studentStatus({ ws: ws(5, 40), lastActive: '2026-12-09', today: T, missed: 0 }).key).toBe('help')
    expect(studentStatus({ ws: ws(40, 40), lastActive: '2026-12-07', today: T, missed: 0 }).key).toBe('help')
    expect(studentStatus({ ws: ws(40, 40), lastActive: '2026-12-08', today: T, missed: 0 }).key).toBe('slight')
  })
  it('a week done in full is on track even with many mistakes (quality is not “behind”)', () => {
    const w = { total: 81, expected: 95, expectedYesterday: 90, effort: { got: 75, expected: 75, expectedYesterday: 64 } } as unknown as import('./weekScore').WeekScore
    expect(studentStatus({ ws: w, lastActive: T, today: T, missed: 0 }).key).toBe('ok')
  })
  it('mistakes: a calm note from 35–60%, orange only below 35% (enough answers)', () => {
    const w = (acc: number) => ({ total: 60, expected: 95, expectedYesterday: 90, effort: { got: 75, expected: 75, expectedYesterday: 64, materialDone: true }, accuracy: { acc, n: 100 } }) as unknown as import('./weekScore').WeekScore
    const s = studentStatus({ ws: w(0.4), lastActive: T, today: T, missed: 0 })
    expect(s.key).toBe('ok'); expect(s.note).toContain('40%')
    expect(studentStatus({ ws: w(0.3), lastActive: T, today: T, missed: 0 }).key).toBe('help')
    expect(studentStatus({ ws: w(0.8), lastActive: T, today: T, missed: 0 }).note).toBeUndefined()
  })
  it('not started and paused are grey', () => {
    expect(studentStatus({ ws: null, lastActive: null, today: T, missed: 0 }).key).toBe('new')
    expect(studentStatus({ ws: ws(0, 40), lastActive: '2026-12-01', today: T, missed: 0 }).key).toBe('pause')
  })
})

describe('gap signal', () => {
  it('explains “a clear ___ between” through the adjective', () => {
    const s = gapSignal('There is a clear ___ between being alone and feeling lonely.', 'distinction')!
    expect(s.snippet).toBe('a clear ___ between')
    expect(s.lines[0]).toContain('clear — ознака')
    expect(s.lines[1]).toContain('between')
  })
  it('has a signal for most word-formation items', () => {
    const n = WF_ITEMS.filter((i) => gapSignal(i.sentence, i.answers[0])).length
    expect(n / WF_ITEMS.length).toBeGreaterThan(0.85)
  })
})

describe('insights', () => {
  it('sorts word-formation mistakes by kind', async () => {
    const { wfError } = await import('./insights')
    expect(wfError('distinctoin', ['distinction'])).toBe('spelling')
    expect(wfError('distinctive', ['distinction'])).toBe('pos')
    expect(wfError('improvment', ['improvement'])).toBe('spelling')
    expect(wfError('requirement', ['requirements'])).toBe('form')
    expect(wfError('diverseness', ['diversity'])).toBe('suffix')
    expect(wfError('table', ['diversity'])).toBe('unknown')
  })
})

describe('traps', () => {
  it('every tagged item marks only its right answer with “-” and uses known codes', async () => {
    const { TRAPS } = await import('../content/traps')
    const { mcqById } = await import('./items')
    const codes = new Set(['nm', 'op', 'wd', 'ex', 'ht', 'ec', 'na', 'ce', 'ws'])
    for (const [id, e] of Object.entries(TRAPS)) {
      const m = mcqById(id)
      expect(m, id).toBeTruthy()
      const t = e.t.split(' ')
      expect(t.length, id).toBe(4)
      t.forEach((x, j) => (j === m!.answer ? expect(x, id).toBe('-') : expect(codes.has(x.split(':')[0]), `${id} ${x}`).toBe(true)))
      expect(m!.traps?.length, id).toBe(4)
    }
  })
})

describe('short texts in the SCIO format', () => {
  it('every item: the certainty question, the key marked “-”, known trap codes', async () => {
    const { SHORT_SC, SHORT_MK1, SHORT_MK2, CERTAIN } = await import('../content/shortTexts')
    const codes = new Set(['nm', 'op', 'wd', 'ex', 'ht', 'ec', 'na', 'ce', 'ws'])
    const all = [...SHORT_SC, ...SHORT_MK1, ...SHORT_MK2]
    expect(all.length).toBe(21)
    for (const x of all) {
      expect(x.stem.startsWith(CERTAIN), x.id).toBe(true)
      const t = x.t.split(' ')
      expect(t.length, x.id).toBe(4)
      t.forEach((c, j) => (j === x.answer ? expect(c, x.id).toBe('-') : expect(codes.has(c.split(':')[0]), `${x.id} ${c}`).toBe(true)))
    }
  })
})

describe('replaced content keeps the work already done', () => {
  it('an answer on an old short text counts for the new one in the plan', async () => {
    const { withRetiredCredit } = await import('./retired')
    const { planStatus } = await import('./progress')
    const a = { id: 'x', student_id: 's', item_id: 'st-01', answer: '1', correct: true, skipped: false, eliminated: 0, time_ms: 1000, context: 'drill' as const, day: '2026-12-01', created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z', deleted: false }
    const credited = withRetiredCredit([a])
    expect(credited.map((x) => x.item_id)).toEqual(['st-01', 'sc-01'])
    // a new student (no old answers) gets nothing extra
    expect(withRetiredCredit([]).length).toBe(0)
    const inp = { today: '2026-12-11', attempt1: '2027-01-30', attempt2: '2027-02-15', attempts: [a], progress: new Map(), marks: new Map(), results: [] }
    expect(planStatus(inp).rows.length).toBeGreaterThan(0)
  })
})

describe('auto trap tags (Use of English, GAP)', () => {
  it('every Use of English / GAP option has a trap that exists in its section', async () => {
    const { reviewMcq } = await import('./items')
    const { trapCard } = await import('../content/trapCatalog')
    const { autoTaggable } = await import('./autoTraps')
    const xs = reviewMcq().filter(autoTaggable)
    expect(xs.length).toBeGreaterThan(500)
    for (const i of xs) {
      expect(i.traps, i.id).toBeTruthy()
      i.traps!.forEach((t, k) => {
        if (k === i.answer) expect(t, i.id).toBeNull()
        else expect(trapCard(t!, i.type), `${i.id} ${t}`).toBeTruthy()
      })
    }
  })
})

describe('SCIO dictionary', () => {
  it('entries are complete and unique, and the know-check holds the right meaning', async () => {
    const { DICT, meaningOptions, dictQueue, dictFor } = await import('./dictionary')
    const ids = new Set<string>()
    for (const d of DICT) {
      expect(ids.has(d.id), d.id).toBe(false); ids.add(d.id)
      expect(['A2', 'B1', 'B2', 'C1', 'C2']).toContain(d.level)
      expect(d.tests.en || d.tests.gap, d.en).toBe(true)
      expect(d.ua && d.example, d.en).toBeTruthy()
      const m = meaningOptions(d)
      expect(m.options.length).toBe(4)
      expect(m.options[m.answer]).toBe(d.ua)
    }
    expect(DICT.length).toBeGreaterThan(450)
    const q = dictQueue(dictFor('both'), new Map())
    expect(q[0].layer).toBe(0)
    expect(dictFor('en').every((d) => d.tests.en)).toBe(true)
    expect(dictFor('gap').every((d) => d.tests.gap)).toBe(true)
  })
})

describe('word plans', () => {
  it('v1 stays for existing students, v2 for new ones; v2 packs are themed pools', async () => {
    const { wordPlan, packsFor, packProgress, PACK_GOAL } = await import('./wordPlan')
    const { withInfo } = await import('./info')
    const { defaultSettings } = await import('./repo')
    const base = defaultSettings('x')
    expect(wordPlan(base)).toBe('v1')
    expect(wordPlan(withInfo(base, { done: true, at: '2026-12-01' }))).toBe('v1')
    expect(wordPlan(withInfo(base, { done: true, at: '2027-01-05' }))).toBe('v2')
    expect(wordPlan(withInfo(base, { done: true, at: '2027-01-05', wordPlan: 'v1' }))).toBe('v1')
    for (const t of ['both', 'en', 'gap'] as const) {
      const ps = packsFor('v2', t)
      expect(ps.length).toBe(8)
      expect(ps[0].title).toBe('Test language')
      expect(ps.every((p) => p.words.length >= PACK_GOAL)).toBe(true)
      const ids = ps.flatMap((p) => p.words.map((w) => w.id))
      expect(new Set(ids).size).toBe(ids.length)
      expect(ps[0].words.some((w) => w.en.includes('→'))).toBe(false) // no word formation pairs
    }
    const p = packsFor('v2')[0]
    const known = new Map(p.words.slice(0, 10).map((w) => [w.id, { status: 'known' } as never]))
    expect(packProgress(p, known).done).toBe(0) // words she already knew do not count as learned
  })
})

describe('word pace', () => {
  it('the goal is learned + pace × days left; +5 is being ahead; known words do not count', async () => {
    const { wordsGoal, dailyPortion } = await import('./dailyWords')
    const map = new Map<string, never>([
      ...Array.from({ length: 40 }, (_, i) => [`a${i}`, { status: 'learned' }] as const),
      ...Array.from({ length: 12 }, (_, i) => [`k${i}`, { status: 'known' }] as const),
    ] as never)
    const g5 = wordsGoal(map, [], '2027-01-20', 5, '2027-01-29')
    expect(g5.daysLeft).toBe(10)
    expect(g5.goal).toBe(40 + 50)
    expect(g5.known).toBe(12)
    expect(wordsGoal(map, [], '2027-01-20', 10, '2027-01-29').goal).toBe(40 + 100)
    expect(wordsGoal(map, [], '2027-02-01', 10, '2027-01-29').goal).toBe(40)
    expect(dailyPortion('x', '2027-01-20', [], 10).allowance).toBe(10)
    expect(dailyPortion('x', '2027-01-20', [], 15).canAddMore).toBe(false)
  })
})

describe('trap examples', () => {
  it('every trap has a real-test style example with four options, a right answer and a trap', async () => {
    const { TRAP_SECTIONS } = await import('../content/trapCatalog')
    const { TRAP_EXAMPLES } = await import('../content/trapExamples')
    for (const s of TRAP_SECTIONS) for (const c of s.cards) {
      const ex = TRAP_EXAMPLES[`${s.id}:${c.code}`]
      expect(ex, `${s.id}:${c.code}`).toBeTruthy()
      expect(ex.o.length).toBe(4)
      expect(ex.a).not.toBe(ex.t)
      expect(/[а-яіїєґ]/i.test(ex.q + ex.o.join('') + (ex.text ?? '')), `${s.id}:${c.code} must be in English`).toBe(false)
    }
  })
})

describe('week words count', () => {
  it('a word forgotten in a review still counts for its week', async () => {
    const { packProgress } = await import('./wordPlan')
    const { PACKS } = await import('./words')
    const p = PACKS[0]
    const map = new Map(p.words.map((w, i) => [w.id, { status: i < 20 ? 'learned' : i < 25 ? 'not_yet' : 'new', reps: i < 25 ? 1 : 0 } as never]))
    // 20 learned + 5 learned before and forgotten in a review = 25
    expect(packProgress(p, map).done).toBe(25)
  })
})

import { pullUp, fixIds } from './pullUp'
import { buildQueue } from './queue'
import { PACKS as V1_PACKS } from './words'
describe('pull up: worked through ≠ mastered', () => {
  const pack = V1_PACKS[0], [a, b, c] = pack.words
  const prog = (id: string, status: 'not_yet' | 'learned', reps = 0) => ({ student_id: 's', word_id: id, status, due: null, interval: 0, reps, lapses: 0, updated_at: '' })
  const progress = new Map([[a.id, prog(a.id, 'not_yet')], [b.id, prog(b.id, 'learned', 2)], [c.id, prog(c.id, 'learned', 1)]])
  const at = (id: string, correct: boolean) => ({ student_id: 's', item_id: `ww:${id}`, answer: '', correct, time_ms: 0, day: '2026-12-01', created_at: '', context: 'workout' }) as unknown as ItemAttempt
  const marks = new Map([['gr:x', { topic: 'gr:x', status: 'review' }]]) as never
  const p = pullUp({ words: pack.words, packs: V1_PACKS, progress: progress as never, attempts: [at(b.id, false), at(c.id, true)], marks, weekN: 8 })
  it('collects not-yet words and failed workout words', () => {
    expect(p.words.map((w) => w.id)).toEqual([a.id])
    expect(p.workout[0].words.map((w) => w.id)).toEqual([b.id])
    expect([...fixIds(p)].sort()).toEqual([a.id, b.id].sort())
  })
  it('the fix deck has them all, no daily limit', () => {
    const q = buildQueue({ set: 'fix', words: pack.words, map: progress as never, today: '2026-12-15', weekN: 3, newLeftToday: 0, ids: fixIds(p) })
    expect(q.map((x) => x.word.id).sort()).toEqual([a.id, b.id].sort())
  })
})

import { OFFICIAL_KEYS, isRight, keyOf, packAnswers, unpackAnswers } from '../content/officialKeys'
import { OFFICIAL_TESTS } from '../content/officialTests'
describe('official PDF keys', () => {
  it('every official test has a full key', () => {
    for (const t of OFFICIAL_TESTS) {
      const k = OFFICIAL_KEYS[t.id]
      expect(k, t.id).toBeTruthy()
      const mcq = typeof k.mcq === 'string' ? [...k.mcq] : k.mcq
      if (t.exam === 'en') { expect(mcq.join('')).toMatch(/^[A-D]{52}$/); expect(k.wf).toHaveLength(8); expect(t.audio).toMatch(/\.mp3$/) }
      else { expect(mcq).toHaveLength(54); expect(mcq.slice(6, 9).every((x) => /^[A-D][E-H]$/.test(x))).toBe(true) }
    }
  })
  it('checks answers and keeps them for the teacher', () => {
    expect(keyOf('AJ_NSZ_2025_2026_T5', 13)).toBe('B')
    expect(isRight('AJ_NSZ_2025_2026_T5', 53, ' relief ')).toBe(true)
    expect(isRight('AJ_NSZ_2025_2026_T6_6', 60, 'renegotiation')).toBe(false)
    expect(isRight('GAP-T5-2024', 7, 'A F')).toBe(true)
    expect(isRight('GAP-T5-2024', 1, 'C')).toBe(true)
    const note = `PDF · x · AJ_NSZ_2025_2026_T5 · ${packAnswers([1, 2, 53], { 1: 'c', 53: 'Relief' })}`
    expect(unpackAnswers(note)).toEqual({ 1: 'C', 2: '', 53: 'RELIEF' })
  })
})

import { buildWeekTodo } from './todo'
import { getWeeks } from './program'
describe('official PDFs are part of the programme', () => {
  const w4 = getWeeks('2027-02-15').find((w) => w.n === 4)!
  it('week 4 has the official English test as a row; the mark ticks it', () => {
    const empty = buildWeekTodo(w4, { attempts: [], marks: new Map() })
    const row = empty.find((r) => r.key === 'pdf-en')
    expect(row?.to).toBe('/train/pdf/AJ_NSZ_2025_2026_T5')
    expect(row?.done).toBe(0)
    const mark = { item_id: 'pdf:AJ_NSZ_2025_2026_T5', correct: true, day: '2026-12-23', created_at: '' } as unknown as ItemAttempt
    expect(buildWeekTodo(w4, { attempts: [mark], marks: new Map() }).find((r) => r.key === 'pdf-en')?.done).toBe(1)
  })
})
