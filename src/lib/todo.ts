import { useSession } from '../app/session'
import { useAccess, useAllWords, useAttempts, useLogs, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { WF_GROUPS, type WfGroup } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { wfById } from './items'
import { attemptedBetween, latestByItem } from './practice'
import { currentWeek, getWeeks, type Week } from './program'
import { daysBetween } from './dates'
import { theoryTopics } from './theory'
import { SECTIONS, sectionItems, shelfUnits, unitState, type Unit } from './sections'
import { dailyPortion } from './dailyWords'
import { buildQueue } from './queue'
import type { ItemAttempt, TheoryMark } from './types'

/* The week as a to-do list: every task of the week once, in the recommended order
   (theory first, then practice), plus a daily “5 words”. Each row knows how far it is,
   where to open it, and roughly how many minutes are left — used to suggest
   “today ≈ 30 min” without taking away the freedom to work ahead. */

export type RowState = 'todo' | 'doing' | 'done'
export interface SubRow { key: string; title: string; state: RowState; to: string; cta: string }
export interface TodoRow { key: string; title: string; sub: string; n: number; done: number; to: string; min: number; subs?: SubRow[]; today?: boolean }

const STRATEGY = [
  { key: 's-bet', week: 1, label: 'Bet or pass', to: '/train/bet', ctx: 'bet' },
  { key: 's-clock', week: 2, label: 'Clock challenge', to: '/train/clock', ctx: 'clock' },
  { key: 's-mix', week: 2, label: 'Daily mix', to: '/train/mix', ctx: 'mix' },
] as const

export const rowState = (r: { n: number; done: number }): RowState => (r.done >= r.n ? 'done' : r.done > 0 ? 'doing' : 'todo')
const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5)

export function buildWeekTodo(w: Week, ctx: { attempts: ItemAttempt[]; marks: Map<string, TheoryMark> }): TodoRow[] {
  const { attempts, marks } = ctx
  const last = latestByItem(attempts)
  const seen = new Set(attempts.map((a) => a.item_id))
  const distinct = (ids: string[]) => ids.filter((id) => seen.has(id)).length
  const hw = w.homework
  const rows: TodoRow[] = []

  // 1. secrets & theory of the week
  const theory = theoryTopics().filter((t) => t.week === w.n)
  if (theory.length) {
    const subs: SubRow[] = theory.map((t) => {
      const m = marks.get(t.id)
      const state: RowState = m?.status === 'got' ? 'done' : m?.views ? 'doing' : 'todo'
      return { key: t.id, title: `${t.kind === 'secret' ? '💡' : '📘'} ${t.title}`, state, to: t.to, cta: state === 'done' ? 'Review' : state === 'doing' ? 'Mark' : 'Read' }
    })
    const done = subs.filter((x) => x.state === 'done').length
    rows.push({ key: 'theory', title: 'Secrets & theory of the week', sub: `${theory.length} topics · read and mark “Got it”`, n: theory.length, done, to: (subs.find((x) => x.state !== 'done') ?? subs[0]).to, min: 3 * (theory.length - done), subs })
  }

  // 2. word formation
  const g = (Object.keys(WF_GROUPS) as WfGroup[]).find((k) => WF_GROUPS[k].week === w.n)
  if (g && hw.wordBuilding > 0) {
    const n = hw.wordBuilding
    const done = Math.min(n, attemptedBetween(attempts, w.start, w.end, (a) => wfById(a.item_id)?.group === g))
    rows.push({ key: 'wf', title: `Word formation · ${WF_GROUPS[g].en}`, sub: `${n} sentences`, n, done, to: `/train/wf?group=${g}`, min: 0.6 * (n - done) })
  }

  // 3. grammar topics
  for (const t of GRAMMAR.filter((x) => x.week === w.n)) {
    const n = Math.min(8, t.items.length)
    const done = Math.min(n, distinct(t.items.map((i) => i.id)))
    rows.push({ key: `gr-${t.id}`, title: `Grammar · ${t.title}`, sub: 'rule + 8 exercises', n, done, to: `/train/grammar/${t.id}`, min: 0.8 * (n - done) + (done ? 0 : 3) })
  }

  // 4. texts and recordings: one row per section, the week's texts inside
  const unitSub = (u: Unit): SubRow => {
    const st = unitState(u, last)
    const answered = u.items.every((i) => last.has(i.id))
    const state: RowState = st.state === 'done' || answered ? 'done' : st.state === 'doing' ? 'doing' : 'todo'
    return { key: u.key, title: u.title, state, to: u.to, cta: st.state === 'new' ? 'Start' : st.state === 'doing' && !answered ? 'Continue' : 'Review' }
  }
  const textRow = (id: string, title: string, sub: string, perQ: number) => {
    const sec = SECTIONS.find((s) => s.id === id)
    if (!sec) return
    const units = sec.shelves.flatMap((sh) => shelfUnits(sh)).filter((u) => u.week === w.n)
    if (!units.length) return
    const subs = units.map(unitSub)
    const done = subs.filter((x) => x.state === 'done').length
    const left = units.filter((_, k) => subs[k].state !== 'done').reduce((m, u) => m + u.items.length * perQ, 0)
    rows.push({ key: id, title: `${title} · ${units.length} ${units.length === 1 ? sub.replace(/s$/, '') : sub}`, sub: '', n: units.length, done, to: (subs.find((x) => x.state !== 'done') ?? subs[0]).to, min: left, subs })
  }
  textRow('listening', 'Listening', 'recordings', 1.7)
  textRow('reading', 'Reading', 'texts', 1.6)
  textRow('gaptext', 'Gap texts', 'texts', 1)

  // 5. sentence gap (single tasks)
  const sg = SECTIONS.find((s) => s.id === 'sentencegap')
  const sgItems = sg ? sectionItems(sg).filter((i) => i.week === w.n) : []
  if (sgItems.length) {
    const done = distinct(sgItems.map((i) => i.id))
    rows.push({ key: 'sentencegap', title: 'Sentence gap', sub: `${sgItems.length} sentences`, n: sgItems.length, done, to: `/train/drill/en_sentence_gap?week=${w.n}`, min: 1 * (sgItems.length - done) })
  }

  // 6. GAP: all task types of the week in one row, at most 8 tasks each
  const gapSecs = SECTIONS.filter((s) => s.exam === 'gap' && sectionItems(s).some((i) => i.week === w.n))
  if (gapSecs.length) {
    const subs: SubRow[] = []
    let n = 0, done = 0
    for (const s of gapSecs) {
      const items = sectionItems(s).filter((i) => i.week === w.n)
      const cap = Math.min(8, items.length)
      const d = Math.min(cap, distinct(items.map((i) => i.id)))
      n += cap; done += d
      const units = s.shelves.flatMap((sh) => shelfUnits(sh)).filter((u) => u.week === w.n)
      const state = rowState({ n: cap, done: d })
      subs.push({ key: s.id, title: `${s.title} · ${cap}`, state, to: units[0]?.to ?? `/train/c/gap`, cta: state === 'done' ? 'Review' : state === 'doing' ? 'Continue' : 'Start' })
    }
    rows.push({ key: 'gap', title: `GAP · ${gapSecs.map((s) => s.title.toLowerCase()).join(' & ')}`, sub: `${n} tasks`, n, done, to: (subs.find((x) => x.state !== 'done') ?? subs[0]).to, min: 1.2 * (n - done), subs })
  }

  // 7. strategy games
  for (const x of STRATEGY.filter((s) => s.week === w.n)) {
    const done = Math.min(10, attempts.filter((a) => a.context === x.ctx).length)
    rows.push({ key: x.key, title: x.label, sub: '10 tasks · strategy', n: 10, done, to: x.to, min: 1 * (10 - done) })
  }
  return rows
}

/** Everything Today needs: the rows, the daily words, and today's suggestion. */
export function useWeekTodo() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const attempts = useAttempts(sid) ?? []
  const marks = useTheoryMarks(sid)
  const logs = useLogs(sid)
  const words = useAllWords(sid)
  const map = useProgressMap(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const week = currentWeek(today, settings.attempt2) ?? getWeeks(settings.attempt2).find((w) => w.start > today) ?? null
  const rows = week ? buildWeekTodo(week, { attempts, marks }) : []

  // daily words
  const portion = dailyPortion(sid, today, logs)
  const queue = buildQueue({ set: 'today', words, map, today, weekN: week?.n ?? null, newLeftToday: portion.left, isOpen: access.isOpen })
  const reviews = queue.filter((q) => q.kind !== 'new').length
  const wordsDone = portion.left === 0 && reviews === 0

  // today's suggestion: the rest of the week spread over the days left (what was done today counts)
  const daysLeft = week ? Math.max(1, daysBetween(today > week.start ? today : week.start, week.end) + 1) : 1
  const doneTodayMin = attempts.filter((a) => a.day === today).length * 1.2 + [...marks.values()].filter((m) => m.last_seen?.slice(0, 10) === today).length * 2
  const leftMin = rows.reduce((m, r) => m + r.min, 0)
  const daily = Math.min(35, Math.max(15, (leftMin + doneTodayMin) / daysLeft))
  let budget = daily - doneTodayMin
  for (const r of rows) {
    if (r.done >= r.n || budget <= 0) continue
    r.today = true
    budget -= Math.max(5, r.min)
  }
  const todayRows = rows.filter((r) => r.today)
  const todayMin = todayRows.reduce((m, r) => m + Math.min(r.min, 15), 0) + (wordsDone ? 0 : 8)
  const next = rows.find((r) => r.done < r.n) ?? null

  return { week, rows, next, todayRows, todayMin: todayRows.length || !wordsDone ? round5(todayMin) : 0, words: { portion, reviews, done: wordsDone, newLeft: queue.filter((q) => q.kind === 'new').length }, sid, today }
}
