import { OFFICIAL_TESTS } from '../content/officialTests'
import { pdfDone } from './mock'
import { withRetiredCredit } from './retired'
import baseline from '../content/baseline-results.json'
import { WF_GROUPS, WF_ITEMS, type WfGroup } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { mcqByType } from './items'
import { getWeeks, type Week } from './program'
import { daysBetween } from './dates'
import { PACKS, type Pack } from './words'
import { everLearned, packProgress, workoutWords } from './wordPlan'
import { theoryTopics } from './theory'
import { TASK_TYPES, EXAM_META, type Exam } from './taskTypes'
import { PENALTY } from './scoring'
import type { ItemAttempt, TestResult, TheoryMark, WordProgress } from './types'

export interface ProgressInput {
  today: string
  attempt1: string
  attempt2: string
  attempts: ItemAttempt[]
  progress: Map<string, WordProgress>
  marks: Map<string, TheoryMark>
  results: TestResult[]
  /** the student's word packs (v1 by default) */
  packs?: Pack[]
  /** her pace: new words a day */
  perDay?: number
  /** GAP students: the GAP maths words (a daily stream of their own, lib/mathWords) count in the words total */
  maths?: boolean
}

/* ─────────────── Calendar ─────────────── */

export function timeline(today: string, attempt1: string, attempt2: string) {
  const weeks = getWeeks(attempt2).filter((w) => w.phase === 1 && w.n >= 1 && w.start < attempt1)
  const start = weeks[0].start
  const total = daysBetween(start, attempt1)
  const dayN = Math.max(0, Math.min(total, daysBetween(start, today) + 1))
  return {
    start, total, dayN,
    daysLeft: Math.max(0, daysBetween(today, attempt1)),
    days2: Math.max(0, daysBetween(today, attempt2)),
    weeks: weeks.map((w) => ({ w, state: today > w.end ? 'past' : today >= w.start ? 'now' : 'future' as 'past' | 'now' | 'future', days: Math.min(daysBetween(w.start, w.end) + 1, daysBetween(w.start, attempt1)) })),
    started: today >= start,
  }
}

/* ─────────────── Plan: what each week asks for, and how much is done ─────────────── */

export interface PlanItem { key: string; week: number; en: string; ua: string; done: number; target: number; to: string }

const uniq = (xs: string[]) => new Set(xs).size

function weekPlan(w: Week, inp: ProgressInput, seen: Set<string>): PlanItem[] {
  const hw = w.homework
  const out: PlanItem[] = []
  const P = (key: string, en: string, ua: string, done: number, target: number, to: string) => { if (target > 0) out.push({ key: `${w.n}-${key}`, week: w.n, en, ua, done: Math.min(done, target), target, to }) }

  // theory of the week first: read before practice
  const th = theoryTopics().filter((t) => t.week === w.n)
  // worked through = she marked it (✓ / ↻ / ?): ↻ and ? go to “Підтягнути”, not to debts
  // the link opens the first unmarked topic itself (the list page made her search for it); its name goes into the title
  const left = th.filter((t) => !inp.marks.get(t.id)?.status)
  P('theory', left.length === 1 ? `Theory · ${left[0].title} · mark it` : 'Week review · theory & secrets', left.length === 1 ? `${left[0].ua} — відкрити й поставити позначку` : 'усі теми тижня ще раз — позначка ✓ / ↻ / ?', th.length - left.length, th.length, left.length === 1 ? left[0].to : `/review-week?w=${w.n}`)

  if (hw.pack) {
    const pack = (inp.packs ?? PACKS).find((p) => p.pack === hw.pack)
    if (pack) {
      const pp = packProgress(pack, inp.progress, inp.perDay)
      // the row opens the workout on the words that are not learned yet
      // worked through: learned + the ones she met and marked “not yet” (those go to “Підтягнути”)
      const notYet = pack.words.filter((x) => inp.progress.get(x.id)?.status === 'not_yet' && !everLearned(inp.progress.get(x.id))).length
      P('words', `Words · pack ${pack.pack}`, `слова: ${pack.title}`, pp.done + notYet, pp.target, `/workout?pack=${pack.pack}&scope=weak`)
      // part of the programme: on the last day of the week, a workout on all the week's words
      // done = finished to the end (every word tried); failed words go to “Підтягнути”
      const ww = inp.attempts.filter((a) => a.item_id.startsWith('ww:'))
      const passed = new Set(ww.filter((a) => a.correct).map((a) => a.item_id.slice(3)))
      const tried = new Set(ww.map((a) => a.item_id.slice(3)))
      P('workout', 'Words workout · all words', 'воркаут по всіх словах тижня', workoutWords(pack, inp.progress).filter((x) => tried.has(x.id)).length, pack.goal ? pp.target : pack.words.length, `/workout?pack=${pack.pack}&scope=${pack.words.some((x) => passed.has(x.id)) ? 'left' : 'all'}`)
    }
  }
  // the official SCIO tests (PDF) of the week: getting to know the real test is part of the programme
  for (const t of OFFICIAL_TESTS.filter((x) => x.week === w.n)) {
    P(`pdf-${t.exam === 'gap' ? 'gap-' : ''}${t.id}`, `Official SCIO test · ${t.title}`, 'офіційний тест SCIO (PDF): ознайомитися обов’язково', pdfDone(t.id, inp.attempts) ? 1 : 0, 1, `/train/pdf/${t.id}`)
  }
  const g = (Object.keys(WF_GROUPS) as WfGroup[]).find((k) => WF_GROUPS[k].week === w.n)
  if (g) {
    const ids = WF_ITEMS.filter((x) => x.group === g).map((x) => x.id)
    P('wf', `Word formation · ${WF_GROUPS[g].en}`, 'вправи на словотвір', uniq(ids.filter((id) => seen.has(id))), Math.min(hw.wordBuilding || 20, ids.length), `/train/wf?group=${g}`)
  }
  for (const t of GRAMMAR.filter((x) => x.week === w.n)) {
    P(`gr-${t.id}`, `Grammar · ${t.title}`, 'граматика', uniq(t.items.map((i) => i.id).filter((id) => seen.has(id))), Math.min(8, t.items.length), `/train/grammar/${t.id}`)
  }
  /** texts (a set = one text; a single item = one text) of these types from this week */
  const texts = (types: string[]) => {
    const all = new Set<string>(), done = new Set<string>()
    for (const t of types) for (const i of mcqByType(t)) if (i.week === w.n) { const k = i.set ?? i.id; all.add(k); if (seen.has(i.id)) done.add(k) }
    return { all: all.size, done: done.size }
  }
  const L = texts(['en_listening']); P('listening', 'Listening', 'аудіювання', L.done, Math.min(hw.listening, L.all), '/train/drill/en_listening')
  const R = texts(['en_short_texts', 'en_long_text']); P('reading', 'Reading texts', 'тексти для читання', R.done, Math.min(hw.reading, R.all), '/train/drill/en_long_text')
  const G = texts(['en_gap_text']); P('gaptexts', 'Gap texts', 'тексти з пропусками', G.done, Math.min(hw.gapTexts, G.all), '/train/drill/en_gap_text')
  for (const t of TASK_TYPES.filter((x) => x.exam === 'gap')) {
    const items = mcqByType(t.id).filter((i) => i.week === w.n)
    if (!items.length) continue
    P(`gap-${t.id}`, `GAP · ${t.en}`, t.ua, uniq(items.map((i) => i.id).filter((id) => seen.has(id))), Math.min(8, items.length), `/train/drill/${t.id}`)
  }
  return out
}

export type PlanStatus = 'notStarted' | 'ahead' | 'on' | 'behind'

export function planStatus(inp: ProgressInput) {
  const seen = new Set(withRetiredCredit(inp.attempts).map((a) => a.item_id)) // replaced content keeps the work already done
  const weeks = getWeeks(inp.attempt2).filter((w) => w.phase === 1 && w.n >= 1 && w.n <= 8)
  const rows = weeks.map((w) => {
    const items = weekPlan(w, inp, seen)
    const target = items.reduce((s, i) => s + i.target, 0)
    const done = items.reduce((s, i) => s + i.done, 0)
    const expected = inp.today > w.end ? 1 : inp.today < w.start ? 0 : (daysBetween(w.start, inp.today) + 1) / (daysBetween(w.start, w.end) + 1)
    return { w, items, target, done, ratio: target ? done / target : 0, expected }
  })
  const due = rows.filter((r) => r.expected > 0)
  const target = due.reduce((s, r) => s + r.target, 0)
  const done = due.reduce((s, r) => s + r.done, 0)
  const exp = due.reduce((s, r) => s + r.target * r.expected, 0)
  const actual = target ? done / target : 0
  const expected = target ? exp / target : 0
  const behindBy = Math.max(0, Math.round(exp - done))
  // a little slack: being a few tasks behind mid-week is normal
  const status: PlanStatus = !due.length ? 'notStarted' : actual >= expected + 0.15 ? 'ahead' : done >= exp - Math.max(3, exp * 0.1) ? 'on' : 'behind'
  const missed = rows.filter((r) => r.expected === 1).flatMap((r) => r.items.filter((i) => i.done < i.target))
  const notStartedNow = rows.filter((r) => r.expected > 0 && r.expected < 1).flatMap((r) => r.items.filter((i) => i.done === 0))
  return { rows, actual, expected, status, behindBy, missed, notStartedNow, done, target }
}

/* ─────────────── Readiness: estimated SCIO score if the test were today ─────────────── */

type Triple = [number, number, number]
const BASE_EN = baseline.find((b) => b.exam === 'en')!
const BASE_GAP = [...baseline].reverse().find((b) => b.exam === 'gap')!
const priorOf = (exam: Exam): Record<string, Triple> =>
  ((exam === 'en' ? (BASE_EN as { bySection?: Record<string, Triple> }).bySection : (BASE_GAP as { bySectionCombined?: Record<string, Triple> }).bySectionCombined) ?? {})

/** Points per question from [correct, wrong, skipped]. */
const rate = ([c, w, s]: Triple, noPenalty = false) => (c + w + s ? (c - (noPenalty ? 0 : w * PENALTY)) / (c + w + s) : 0)

export interface TypeReadiness { id: string; en: string; ua: string; weight: number; prior: number; practice: number | null; n: number; est: number }

const RECENT = 20
const FULL_TRUST = 15

export function readiness(inp: ProgressInput, exam: Exam) {
  const prior = priorOf(exam)
  const byItemType = new Map<string, string>()
  for (const t of TASK_TYPES.filter((x) => x.exam === exam)) {
    if (t.id === 'en_word_formation') for (const i of WF_ITEMS) byItemType.set(i.id, t.id)
    else for (const i of mcqByType(t.id)) byItemType.set(i.id, t.id)
  }
  const recent = new Map<string, ItemAttempt[]>()
  for (const a of [...inp.attempts].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    const t = byItemType.get(a.item_id)
    if (!t) continue
    const arr = recent.get(t) ?? []
    if (arr.length < RECENT) { arr.push(a); recent.set(t, arr) }
  }
  const types: TypeReadiness[] = TASK_TYPES.filter((x) => x.exam === exam).map((t) => {
    const p = prior[t.id] ? rate(prior[t.id], t.noPenalty) : 0
    const as = recent.get(t.id) ?? []
    const c = as.filter((a) => a.correct).length, s = as.filter((a) => a.skipped).length
    const practice = as.length ? rate([c, as.length - c - s, s], t.noPenalty) : null
    const trust = Math.min(1, as.length / FULL_TRUST)
    const est = practice == null ? p : trust * practice + (1 - trust) * p
    return { id: t.id, en: t.en, ua: t.ua, weight: t.range[1] - t.range[0] + 1, prior: p, practice, n: as.length, est }
  })
  const items = EXAM_META[exam].items
  const pct = (f: (t: TypeReadiness) => number) => Math.max(0, types.reduce((s, t) => s + t.weight * f(t), 0) / items)
  const base = exam === 'en' ? BASE_EN : BASE_GAP
  // the start is measured the same way as the estimate (by type), so “+N” only shows real growth
  const startPct = pct((t) => t.prior)
  const tests = inp.results.filter((r) => r.exam === exam && !r.note.startsWith('baseline') && r.date > base.date).sort((a, b) => a.date.localeCompare(b.date))
  const last = tests[tests.length - 1]
  return {
    exam, types, estimate: pct((t) => t.est), start: startPct, startDate: base.date,
    last: last ? { date: last.date, pct: Math.max(0, last.score / items), kind: last.kind } : null,
    answers: types.reduce((s, t) => s + t.n, 0),
  }
}
