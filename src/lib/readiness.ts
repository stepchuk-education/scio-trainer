import { everLearned } from './stats'
import { MATH_WORDS } from './mathWords'
import { planStatus, type ProgressInput } from './progress'
import { SEALED_SETS, setUsed } from './mock'
import { secretsTotal } from './theory'
import { latestByItem } from './practice'
import { PACKS } from './words'
import { packProgress } from './wordPlan'
import type { TestResult } from './types'

/* “Preparation”: how much of what earns points has been done — one honest number from five parts.
   Weights agreed with the teacher: programme 35 · words 20 · strategy 15 · mock tests 20 · fixing mistakes 10. */

export interface PrepPart { key: string; en: string; ua: string; weight: number; ratio: number; detail: string }

/** the in-app mock tests of the programme (official PDFs are optional and do not count) */
const PLANNED_MOCKS = SEALED_SETS.length

export function preparation(inp: ProgressInput): { total: number; parts: PrepPart[] } {
  const plan = planStatus(inp)
  const pTarget = plan.rows.reduce((m, r) => m + r.target, 0)
  const pDone = plan.rows.reduce((m, r) => m + r.done, 0)

  const wp = (inp.packs ?? PACKS).map((p) => packProgress(p, inp.progress, inp.perDay))
  // + the GAP maths words (their own daily stream) for GAP students
  const mw = inp.maths ? MATH_WORDS : []
  const words = { length: wp.reduce((m, x) => m + x.target, 0) + mw.length }
  const wDone = wp.reduce((m, x) => m + x.done, 0) + mw.filter((d) => everLearned(inp.progress.get(d.id))).length

  const sec = secretsTotal(inp.marks)
  const strat = inp.attempts.filter((a) => a.context === 'bet' || a.context === 'clock' || a.context === 'mix').length
  const stratRatio = (sec.total ? sec.got / sec.total : 0) * 0.7 + Math.min(1, strat / 30) * 0.3

  const mocks = SEALED_SETS.filter((x) => setUsed(x, inp.attempts)).length
  const mockRatio = Math.min(1, mocks / PLANNED_MOCKS)

  const last = latestByItem(inp.attempts)
  const everWrong = new Set(inp.attempts.filter((a) => !a.correct).map((a) => a.item_id))
  const fixed = [...everWrong].filter((id) => last.get(id)?.correct).length
  const fixRatio = everWrong.size ? fixed / everWrong.size : 0

  const parts: PrepPart[] = [
    { key: 'plan', en: 'Programme', ua: 'Матеріал програми', weight: 35, ratio: pTarget ? pDone / pTarget : 0, detail: `${pDone}/${pTarget} завдань` },
    { key: 'words', en: 'Words', ua: 'Слова', weight: 20, ratio: wDone / words.length, detail: `${wDone}/${words.length}` },
    { key: 'strategy', en: 'Strategy', ua: 'Стратегія', weight: 15, ratio: stratRatio, detail: `секретики ${sec.got}/${sec.total} · тренувань ${Math.min(strat, 30)}/30` },
    { key: 'mocks', en: 'Mock tests', ua: 'Пробні тести', weight: 20, ratio: mockRatio, detail: `${Math.min(mocks, PLANNED_MOCKS)}/${PLANNED_MOCKS}` },
    { key: 'fix', en: 'Fixing mistakes', ua: 'Робота над помилками', weight: 10, ratio: fixRatio, detail: everWrong.size ? `виправлено ${fixed}/${everWrong.size}` : 'помилок ще не було' },
  ]
  const total = parts.reduce((m, p) => m + p.weight * Math.min(1, p.ratio), 0) / 100
  return { total, parts }
}

/* ───────── Mock test results: one comparable percentage per test ───────── */

export interface MockRow { r: TestResult; max: number; pct: number; label: string }

export function mockRows(results: TestResult[]): MockRow[] {
  return results.filter((r) => r.kind === 'mock' && !r.deleted).map((r) => {
    const noListening = r.note.includes('без аудіювання')
    const max = r.exam === 'en' ? (noListening ? 48 : 60) : r.note.includes('gapsampletest') || r.note.includes('sample') ? 25 : 54
    const where = r.note.startsWith('PDF') ? `PDF${noListening ? ' · без аудіювання' : ''}` : 'у застосунку'
    return { r, max, pct: Math.max(0, r.score) / max, label: `${r.exam === 'en' ? 'English' : 'GAP'} · ${where}` }
  }).sort((a, b) => b.r.date.localeCompare(a.r.date))
}

/** Average score (as % of the maximum) per exam, so tests with and without listening can be compared. */
export function mockAverages(results: TestResult[]) {
  const rows = mockRows(results)
  // the score in SCIO points (as on the real result) when all tests have the same maximum; % of the maximum always
  const avg = (e: 'en' | 'gap') => {
    const xs = rows.filter((x) => x.r.exam === e)
    if (!xs.length) return null
    const same = xs.every((x) => x.max === xs[0].max)
    const pct = xs.reduce((m, x) => m + x.pct, 0) / xs.length
    // tests of different length (e.g. without listening): the average brought to the full test's maximum
    const full = e === 'en' ? 60 : 54
    return { pct, n: xs.length, pts: same ? xs.reduce((m, x) => m + x.r.score, 0) / xs.length : pct * full, max: same ? xs[0].max : full, approx: !same }
  }
  return { en: avg('en'), gap: avg('gap'), rows }
}
