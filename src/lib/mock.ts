import { OFFICIAL_TESTS, type OfficialTest } from '../content/officialTests'
import type { TestResult } from './types'
import { SEALED_GAP_MOCK, SEALED_GAP_MOCK_2, SEALED_EN_MOCK, SEALED_EN_MOCK_WF, SEALED_EN_MOCK_2, SEALED_EN_MOCK_2_WF, mcqById, wfById, type McqItem } from './items'
import type { WfItem } from '../content/wordFormation'
import { TASK_TYPES, type Exam } from './taskTypes'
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

/* Every in-app mock is a sealed set of brand-new items (written by ABROAD in the SCIO format):
   never built from the practice bank, so the score stays realistic right up to the exam. */
export interface SealedSet { id: string; exam: Exam; week: number; mcq: McqItem[]; wf: WfItem[] }
export const SEALED_SETS: SealedSet[] = [
  { id: 'en-1', exam: 'en', week: 2, mcq: SEALED_EN_MOCK, wf: SEALED_EN_MOCK_WF },
  { id: 'en-2', exam: 'en', week: 7, mcq: SEALED_EN_MOCK_2, wf: SEALED_EN_MOCK_2_WF },
  { id: 'gap-1', exam: 'gap', week: 5, mcq: SEALED_GAP_MOCK, wf: [] },
  { id: 'gap-2', exam: 'gap', week: 8, mcq: SEALED_GAP_MOCK_2, wf: [] },
]
/** in-app mocks planned by the program (later sets are still being written) */
export const PLANNED_WEEKS: Record<Exam, number[]> = { en: [2, 7], gap: [5, 8] }

export const setUsed = (st: SealedSet, a: ItemAttempt[]) => st.mcq.some((i) => a.some((x) => x.item_id === i.id))
/** Has the student already taken the sealed GAP mock 1? (kept for older callers) */
export const sealedGapUsed = (a: ItemAttempt[]) => setUsed(SEALED_SETS.find((x) => x.id === 'gap-1')!, a)

/** The next in-app mock for this student: a ready set, or the week of the next planned one. */
export function nextMock(exam: Exam, a: ItemAttempt[], open: Open = () => true): { set: SealedSet | null; done: number; nextWeek: number | null; planned: number } {
  const sets = SEALED_SETS.filter((x) => x.exam === exam)
  const done = sets.filter((x) => setUsed(x, a)).length
  const fresh = sets.find((x) => !setUsed(x, a))
  const nextWeek = fresh?.week ?? PLANNED_WEEKS[exam][done] ?? null
  return { set: fresh && open(fresh.week) ? fresh : null, done, nextWeek, planned: PLANNED_WEEKS[exam].length }
}

/** The questions of a sealed set, numbered as in the real test (word formation last). */
export function mockQuestions(st: SealedSet): MockQ[] {
  return [
    ...st.mcq.map((it, k) => ({ n: k + 1, type: it.type, id: it.id, kind: 'mcq' as const })),
    ...st.wf.map((it, k) => ({ n: st.mcq.length + k + 1, type: 'en_word_formation', id: it.id, kind: 'wf' as const })),
  ]
}

/** Build the next mock, or null when no new set is available yet. */
export function buildMock(exam: Exam, a: ItemAttempt[], open: Open = () => true): MockQ[] | null {
  const { set } = nextMock(exam, a, open)
  return set ? mockQuestions(set) : null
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

/* ───────── “Test of the week”: which tests a program week asks for, and are they done? ───────── */

export type WeekTest = { kind: 'pdf'; test: OfficialTest } | { kind: 'app'; set: SealedSet }
export function weekTests(week: number): WeekTest[] {
  return [
    ...SEALED_SETS.filter((x) => x.week === week).map((set) => ({ kind: 'app' as const, set })),
    ...OFFICIAL_TESTS.filter((t) => t.week === week && !t.note?.startsWith('Extra') && !t.url.includes('online')).map((test) => ({ kind: 'pdf' as const, test })),
  ]
}
/** Official PDFs (answers visible in them): finished on this device — a tick in the to-do, no result saved. */
const PDF_DONE = 'scio.pdfDone'
export function markPdfDone(id: string) {
  try { const xs = new Set<string>(JSON.parse(localStorage.getItem(PDF_DONE) ?? '[]')); xs.add(id); localStorage.setItem(PDF_DONE, JSON.stringify([...xs])) } catch { /* private mode */ }
}
const pdfDoneHere = (id: string) => { try { return (JSON.parse(localStorage.getItem(PDF_DONE) ?? '[]') as string[]).includes(id) } catch { return false } }

export function weekTestDone(wt: WeekTest, results: TestResult[], a: ItemAttempt[]): boolean {
  if (wt.kind === 'app') return setUsed(wt.set, a)
  if (typeof localStorage !== 'undefined' && pdfDoneHere(wt.test.id)) return true
  return results.some((r) => !r.deleted && (r.note.includes(`· ${wt.test.id}`) || r.note === `PDF · ${wt.test.title}`))
}

/** Mock tests of past weeks she has not done yet: they stay in “from past weeks” until done (not in the plan %). */
export function missedMocks(weekN: number, results: TestResult[], attempts: ItemAttempt[], tests: 'en' | 'gap' | 'both' = 'both') {
  const out: Array<{ key: string; week: number; en: string; ua: string; done: number; target: number; to: string }> = []
  for (let n = 1; n < weekN; n++) {
    for (const x of weekTests(n)) {
      if (x.kind !== 'app') continue // official PDFs are optional: no reminders
      const exam = x.set.exam
      if (tests !== 'both' && tests !== exam) continue
      if (weekTestDone(x, results, attempts)) continue
      out.push({
        key: `${n}-mock-${exam}-app`, week: n,
        en: `★ ${exam === 'en' ? 'English' : 'GAP'} mock test · in the app`,
        ua: 'обов’язковий пробний тест', done: 0, target: 1,
        to: `/train/mock/${exam}`,
      })
    }
  }
  return out
}
