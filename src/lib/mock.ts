import { MCQ_ITEMS, SEALED_GAP_MOCK, SEALED_EN_MOCK, SEALED_EN_MOCK_WF, mcqById, wfById, type McqItem } from './items'
import { WF_ITEMS, type WfItem } from '../content/wordFormation'
import { TASK_TYPES, type Exam } from './taskTypes'
import { pickSet, pickTextSet } from './practice'
import { normalize } from './words'
import type { ItemAttempt } from './types'

/** One question in a mock test, numbered as in the real SCIO test. */
export interface MockQ { n: number; type: string; id: string; kind: 'mcq' | 'wf' }

export type Answer = number | string | [number | null, number | null]

export interface MockState {
  exam: Exam
  qs: MockQ[]
  answers: Record<number, Answer>
  crossed: Record<number, number[]>
  crossed2: Record<number, number[]>
  flags: number[]
  plays: Record<string, number>
  startedAt: number
  endsAt: number
  finished?: boolean
}

export const MOCK_META: Record<Exam, { minutes: number; items: number; half: number }> = {
  en: { minutes: 60, items: 60, half: 30 },
  gap: { minutes: 80, items: 54, half: 40 },
}

type Open = (week: number) => boolean
const byType = (t: string, open: Open) => MCQ_ITEMS.filter((i) => i.type === t && open(i.week))

/** n items of a set-based type: whole texts first, topped up from another text. */
function fromSets(type: string, n: number, a: ItemAttempt[], open: Open): McqItem[] {
  const out: McqItem[] = []
  let pool = byType(type, open).filter((i) => i.set)
  while (out.length < n && pool.length) {
    const set = pickTextSet(pool, a)
    out.push(...set.slice(0, n - out.length))
    pool = pool.filter((i) => i.set !== set[0].set)
  }
  return out
}
const singles = (type: string, n: number, a: ItemAttempt[], open: Open) => pickSet(byType(type, open).filter((i) => !i.set), a, n)

/** Has the student already taken the sealed GAP mock? */
export const sealedGapUsed = (a: ItemAttempt[]) => SEALED_GAP_MOCK.some((i) => a.some((x) => x.item_id === i.id))
/** Has the student already taken the sealed English mock? */
export const sealedEnUsed = (a: ItemAttempt[]) => SEALED_EN_MOCK.some((i) => a.some((x) => x.item_id === i.id))
export const sealedUsed = (exam: Exam, a: ItemAttempt[]) => (exam === 'en' ? sealedEnUsed(a) : sealedGapUsed(a))

/**
 * Build a full mock test with the real section order.
 * GAP: the first in-app mock is the sealed set (never seen in practice); later ones draw from the practice bank.
 */
/** `open`: only items from weeks already open for the student, so a mock never shows future material. */
export function buildMock(exam: Exam, a: ItemAttempt[], open: Open = () => true): MockQ[] {
  if (exam === 'gap' && !sealedGapUsed(a) && SEALED_GAP_MOCK.length === 54) {
    return SEALED_GAP_MOCK.map((it, k) => ({ n: k + 1, type: it.type, id: it.id, kind: 'mcq' as const }))
  }
  if (exam === 'en' && !sealedEnUsed(a) && SEALED_EN_MOCK.length === 52 && SEALED_EN_MOCK_WF.length === 8) {
    return [
      ...SEALED_EN_MOCK.map((it, k) => ({ n: k + 1, type: it.type, id: it.id, kind: 'mcq' as const })),
      ...SEALED_EN_MOCK_WF.map((it, k) => ({ n: 53 + k, type: 'en_word_formation', id: it.id, kind: 'wf' as const })),
    ]
  }
  const parts: Array<{ type: string; items: Array<McqItem | WfItem>; kind: 'mcq' | 'wf' }> = []
  const m = (type: string, items: McqItem[]) => parts.push({ type, items, kind: 'mcq' })
  if (exam === 'en') {
    m('en_listening', [...fromSets('en_listening', 6, a, open), ...singles('en_listening', 6, a, open)])
    m('en_long_text', fromSets('en_long_text', 11, a, open))
    m('en_short_texts', singles('en_short_texts', 4, a, open))
    m('en_gap_text', fromSets('en_gap_text', 16, a, open))
    m('en_sentence_gap', singles('en_sentence_gap', 9, a, open))
    parts.push({ type: 'en_word_formation', items: pickSet(WF_ITEMS.filter((w) => open(w.week)), a, 8), kind: 'wf' })
  } else {
    m('gap_sentence_completion', singles('gap_sentence_completion', 3, a, open))
    m('gap_analogies', singles('gap_analogies', 3, a, open))
    m('gap_syn_ant', singles('gap_syn_ant', 3, a, open))
    m('gap_odd_part', singles('gap_odd_part', 5, a, open))
    m('gap_short_texts', singles('gap_short_texts', 6, a, open))
    m('gap_long_text', fromSets('gap_long_text', 6, a, open))
    m('gap_graphs', fromSets('gap_graphs', 6, a, open))
    m('gap_compare', singles('gap_compare', 6, a, open))
    m('gap_sufficiency', singles('gap_sufficiency', 2, a, open))
    m('gap_maths', singles('gap_maths', 5, a, open))
    m('gap_word_problems', singles('gap_word_problems', 3, a, open))
    m('gap_logic', fromSets('gap_logic', 6, a, open))
  }
  const qs: MockQ[] = []
  for (const p of parts) for (const it of p.items) qs.push({ n: qs.length + 1, type: p.type, id: it.id, kind: p.kind })
  return qs
}

export const qItem = (q: MockQ) => (q.kind === 'wf' ? wfById(q.id) : mcqById(q.id))

export function isAnswered(q: MockQ, ans: Answer | undefined): boolean {
  if (ans == null) return false
  if (Array.isArray(ans)) return ans[0] != null && ans[1] != null
  if (typeof ans === 'string') return ans.trim() !== ''
  return true
}

export function isCorrect(q: MockQ, ans: Answer | undefined): boolean {
  if (!isAnswered(q, ans)) return false
  if (q.kind === 'wf') {
    const w = wfById(q.id)!
    return w.answers.some((x) => normalize(x) === normalize(String(ans)))
  }
  const m = mcqById(q.id)!
  if (m.pair) { const [x, y] = ans as [number, number]; return x === m.answer && y === m.pair.answer }
  return ans === m.answer
}

export interface MockResult {
  score: number; correct: number; wrong: number; skipped: number; wfFilled: number; blind: number
  bySection: Record<string, [number, number, number]>
}

export function scoreMock(s: MockState): MockResult {
  const bySection: Record<string, [number, number, number]> = {}
  let score = 0, correct = 0, wrong = 0, skipped = 0, wfFilled = 0, blind = 0
  for (const q of s.qs) {
    const t = TASK_TYPES.find((x) => x.id === q.type)
    const sec = (bySection[q.type] ??= [0, 0, 0])
    const ans = s.answers[q.n]
    if (!isAnswered(q, ans)) { skipped++; sec[2]++; continue }
    if (q.kind === 'wf') wfFilled++
    if (isCorrect(q, ans)) { correct++; sec[0]++; score += 1 }
    else { wrong++; sec[1]++; if (!t?.noPenalty) score -= 1 / 3 }
    if (q.kind === 'mcq') {
      const m = mcqById(q.id)!
      const c1 = s.crossed[q.n]?.length ?? 0
      const c2 = s.crossed2[q.n]?.length ?? 0
      if ((m.pair ? Math.min(c1, c2) : c1) === 0) blind++
    }
  }
  return { score, correct, wrong, skipped, wfFilled, blind, bySection }
}
