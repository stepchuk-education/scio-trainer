import { useSession } from '../app/session'
import { OFFICIAL_TESTS } from '../content/officialTests'
import { missedMocks, pdfDone, SEALED_SETS, setUsed, weekTests, weekTestDone } from './mock'
import type { TestResult } from './types'
import type { WordProgress } from './types'
import { planOf } from './wordPlan'
import { withDict } from './dictionary'
import { perDayOf } from './dailyWords'
import { readInfo, type Tests } from './info'
import { useAccess, useLocalResults, useAllWords, useAttempts, useGames, useLogs, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { NORM } from './norms'
import { WF_GROUPS, type WfGroup } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { wfById } from './items'
import { attemptedBetween, latestByItem } from './practice'
import { withRetiredCredit } from './retired'
import { currentWeek, getWeeks, type Week } from './program'
import { daysBetween } from './dates'
import { theoryTopics } from './theory'
import { planStatus } from './progress'
import { SECRETS } from '../content/secrets'
import { SECTIONS, sectionItems, shelfUnits, unitState, type Unit } from './sections'
import { dailyPortion } from './dailyWords'
import { buildQueue } from './queue'
import { PACKS, type Pack } from './words'
import { workoutWords } from './wordPlan'
import { fmtEn } from './dates'
import type { ItemAttempt, TheoryMark } from './types'
import { applyTodoPlan, readTodoPlan, startKey } from './teacherPlan'
import { mathWordsToday, mathsOn } from './mathWords'

/* The week as a to-do list: every task of the week once, in the recommended order
   (theory first, then practice), plus a daily “5 words”. Each row knows how far it is,
   where to open it, and roughly how many minutes are left — used to suggest
   “today ≈ 30 min” without taking away the freedom to work ahead. */

export type RowState = 'todo' | 'doing' | 'done'
export interface SubRow { key: string; title: string; state: RowState; to: string; cta: string; tag?: string; secret?: boolean }
export interface TodoRow { key: string; title: string; sub: string; n: number; done: number; to: string; min: number; subs?: SubRow[]; today?: boolean; /** a must-do of the programme (the in-app mock test): highlighted */ star?: boolean; /** an official SCIO test (PDF) */ pdf?: boolean; /** the teacher's plan for this row (lib/teacherPlan) */ teacher?: 'start' | 'down' }

const STRATEGY = [
  { key: 's-bet', week: 1, label: 'Bet or pass', to: '/train/bet', ctx: 'bet' },
  { key: 's-clock', week: 2, label: 'Clock challenge', to: '/train/clock', ctx: 'clock' },
  { key: 's-mix', week: 2, label: 'Daily mix', to: '/train/mix', ctx: 'mix' },
] as const

export const rowState = (r: { n: number; done: number }): RowState => (r.done >= r.n ? 'done' : r.done > 0 ? 'doing' : 'todo')
const round5 = (x: number) => Math.max(5, Math.round(x / 5) * 5)

/** ctx.preview: the teacher's look at the to-do — every task opens (nothing is saved there), locked ones too */
export function buildWeekTodo(w: Week, ctx: { attempts: ItemAttempt[]; marks: Map<string, TheoryMark>; today?: string; packs?: Pack[]; progress?: Map<string, WordProgress>; perDay?: number; results?: TestResult[]; preview?: boolean }): TodoRow[] {
  const { attempts, marks } = ctx
  // replaced content keeps the work already done (lib/retired)
  const credited = withRetiredCredit(attempts)
  const last = latestByItem(credited)
  const seen = new Set(credited.map((a) => a.item_id))
  const distinct = (ids: string[]) => ids.filter((id) => seen.has(id)).length
  const hw = w.homework
  const rows: TodoRow[] = []

  // secrets and theory live inside the task they explain (read right before practising)
  const topics = theoryTopics().filter((t) => t.week === w.n)
  const used = new Set<string>()
  const topicSub = (id: string): SubRow | null => {
    const t = topics.find((x) => x.id === id)
    if (!t) return null
    used.add(id)
    const m = marks.get(t.id)
    // worked through = any mark; ↻ / ? are done too, but go to “Підтягнути”
    const state: RowState = m?.status ? 'done' : m?.views ? 'doing' : 'todo'
    const tag = m?.status === 'review' ? '↻ підтягнути' : m?.status === 'lost' ? '? підтягнути' : undefined
    return { key: t.id, title: `${t.kind === 'secret' ? '💡 Secret' : '📘 Theory'} · ${t.title}`, state, to: t.to, cta: state === 'done' ? 'Review' : state === 'doing' ? 'Mark' : 'Read', secret: true, tag }
  }
  const secretsFor = (types: string[]) => SECRETS.filter((x) => x.types.some((ty) => types.includes(ty))).map((x) => topicSub(`secret:${x.id}`)).filter((x): x is SubRow => !!x)
  const theoryMin = (subs: SubRow[]) => subs.filter((x) => x.secret && x.state !== 'done').length * NORM.theory

  // 2. word formation
  const g = (Object.keys(WF_GROUPS) as WfGroup[]).find((k) => WF_GROUPS[k].week === w.n)
  if (g && hw.wordBuilding > 0) {
    const n = hw.wordBuilding
    const done = Math.min(n, attemptedBetween(attempts, w.start, w.end, (a) => wfById(a.item_id)?.group === g))
    // theory first, then the secret, then practice
    const subs = [topicSub(`wf:${g}`), ...secretsFor(['en_word_formation'])].filter((x): x is SubRow => !!x)
    subs.push({ key: 'wf-practice', title: `✍️ Practice · ${n} sentences`, state: rowState({ n, done }), to: `/train/wf?group=${g}`, cta: done >= n ? 'Review' : done ? 'Continue' : 'Start' })
    rows.push({ key: 'wf', title: `Word formation · ${WF_GROUPS[g].en}`, sub: `${n} sentences`, n, done, to: `/train/wf?group=${g}`, min: NORM.wfSentence * (n - done) + theoryMin(subs), subs })
  }

  // 3. grammar topics
  for (const t of GRAMMAR.filter((x) => x.week === w.n)) {
    const n = Math.min(8, t.items.length)
    const done = Math.min(n, distinct(t.items.map((i) => i.id)))
    const rule = topicSub(`gr:${t.id}`)
    const subs = rule ? [rule, { key: `gr-${t.id}-practice`, title: `✍️ Practice · ${n} exercises`, state: rowState({ n, done }), to: `/train/grammar/${t.id}/practice`, cta: done >= n ? 'Review' : done ? 'Continue' : 'Start' }] : undefined
    rows.push({ key: `gr-${t.id}`, title: `Grammar · ${t.title}`, sub: 'rule + 8 exercises', n, done, to: `/train/grammar/${t.id}`, min: NORM.grammarEx * (n - done) + (rule ? theoryMin([rule]) : done ? 0 : NORM.grammarRule), subs })
  }

  // 4. texts and recordings: one row per section, the week's texts inside
  const unitSub = (u: Unit): SubRow => {
    const st = unitState(u, last)
    const answered = u.items.every((i) => last.has(i.id))
    const state: RowState = st.state === 'done' || answered ? 'done' : st.state === 'doing' ? 'doing' : 'todo'
    return { key: u.key, title: u.title, state, to: u.to, cta: st.state === 'new' ? 'Start' : st.state === 'doing' && !answered ? 'Continue' : 'Review' }
  }
  const textRow = (id: string, title: string, sub: string, perUnit: number) => {
    const sec = SECTIONS.find((x) => x.id === id)
    if (!sec) return
    const withShelf = sec.shelves.flatMap((sh) => shelfUnits(sh).filter((u) => u.week === w.n).map((u) => ({ u, sh })))
    if (!withShelf.length) return
    const units = withShelf.map((x) => x.u)
    const taskSubs = withShelf.map(({ u, sh }) => ({ ...unitSub(u), tag: sec.shelves.length > 1 ? (sh.key === 'long' ? 'long' : 'short') : undefined }))
    const secretSubs = secretsFor(sec.shelves.map((sh) => sh.type))
    const done = taskSubs.filter((x) => x.state === 'done').length
    const left = units.filter((_, k) => taskSubs[k].state !== 'done').length * perUnit
    const subs = [...secretSubs, ...taskSubs]
    rows.push({ key: id, title: `${title} · ${units.length} ${units.length === 1 ? sub.replace(/s$/, '') : sub}`, sub: '', n: units.length, done, to: (taskSubs.find((x) => x.state !== 'done') ?? taskSubs[0]).to, min: left + theoryMin(subs), subs })
  }
  textRow('listening', 'Listening', 'recordings', NORM.listening)
  textRow('reading', 'Reading', 'texts', NORM.reading)
  textRow('gaptext', 'Gap texts', 'texts', NORM.gapText)

  // 5. sentence gap (single tasks)
  const sg = SECTIONS.find((s) => s.id === 'sentencegap')
  const sgItems = sg ? sectionItems(sg).filter((i) => i.week === w.n) : []
  if (sgItems.length) {
    const done = distinct(sgItems.map((i) => i.id))
    const sec2 = secretsFor(['en_sentence_gap'])
    const subs = sec2.length ? [...sec2, { key: 'sg-practice', title: `✍️ Practice · ${sgItems.length} sentences`, state: rowState({ n: sgItems.length, done }), to: `/train/drill/en_sentence_gap?week=${w.n}`, cta: done >= sgItems.length ? 'Review' : done ? 'Continue' : 'Start' }] : undefined
    rows.push({ key: 'sentencegap', title: 'Sentence gap', sub: `${sgItems.length} sentences`, n: sgItems.length, done, to: `/train/drill/en_sentence_gap?week=${w.n}`, min: NORM.sentenceGap * (sgItems.length - done) + (sec2.length ? theoryMin(sec2) : 0), subs })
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
      subs.push({ key: s.id, title: `${s.title} · ${cap}`, state, to: units[0]?.to ?? `/train/c/gapv`, cta: state === 'done' ? 'Review' : state === 'doing' ? 'Continue' : 'Start' })
    }
    const gsec = secretsFor(gapSecs.flatMap((x) => x.shelves.map((sh) => sh.type)))
    rows.push({ key: 'gap', title: `GAP · ${gapSecs.map((s) => s.title.toLowerCase()).join(' & ')}`, sub: `${n} tasks`, n, done, to: (subs.find((x) => x.state !== 'done') ?? subs[0]).to, min: NORM.gapTask * (n - done) + theoryMin(gsec), subs: [...gsec, ...subs] })
  }

  // 7. strategy games
  for (const x of STRATEGY.filter((s) => s.week === w.n)) {
    const done = Math.min(10, attempts.filter((a) => a.context === x.ctx).length)
    const general = topics.filter((t) => t.kind === 'secret' && !used.has(t.id) && SECRETS.find((z) => `secret:${z.id}` === t.id)?.types.length === 0).map((t) => topicSub(t.id)!).filter(Boolean)
    const subs = general.length ? [...general, { key: `${x.key}-play`, title: `🎯 ${x.label} · 10 tasks`, state: rowState({ n: 10, done }), to: x.to, cta: done >= 10 ? 'Review' : done ? 'Continue' : 'Start' }] : undefined
    rows.push({ key: x.key, title: x.label, sub: '10 tasks · strategy', n: 10, done, to: x.to, min: NORM.strategyTask * (10 - done) + (subs ? theoryMin(subs) : 0), subs })
  }
  // 8. the week's words workout: part of the programme, opens on the last day of the week
  const wpack = (ctx.packs ?? PACKS).find((p) => p.pack === hw.pack)
  if (wpack) {
    // done = finished to the end (every word tried); failed words go to “Підтягнути”
    const tried = new Set(attempts.filter((a) => a.item_id.startsWith('ww:')).map((a) => a.item_id.slice(3)))
    const ws = ctx.progress ? workoutWords(wpack, ctx.progress) : wpack.words
    const n = wpack.goal ? (ctx.perDay ?? 5) * 7 : ws.length, done = Math.min(n, ws.filter((x) => tried.has(x.id)).length)
    const forHer = !ctx.today || ctx.today >= w.end
    const open = forHer || !!ctx.preview
    rows.push({ key: 'workout', title: `Words workout · ${n} words`, sub: forHer ? '5 вправ на кожне слово тижня' : ctx.preview ? `в учня відкриється ${fmtEn(w.end)} · ви бачите заздалегідь` : `відкриється ${fmtEn(w.end)} — в останній день тижня`, n, done, to: open ? `/workout?pack=${wpack.pack}&scope=${done > 0 && done < n ? 'left' : 'all'}` : '', min: done >= n ? 0 : NORM.workoutWord * (n - done) })
  }
  // 8b. the week's review of theory & secrets: every topic of the week once more, each marked ✓ / ↻ / ? —
  // opens on the last day of the week (or earlier, once every other task of the week is done); counts in the plan
  if (topics.length) {
    const done = topics.filter((t) => !!marks.get(t.id)?.status).length
    const others = rows.filter((r) => !r.key.startsWith('mock-') && !r.key.startsWith('pdf-'))
    const forHer = !ctx.today || ctx.today >= w.end || others.every((r) => r.done >= r.n) || done >= topics.length
    const open = forHer || !!ctx.preview
    rows.push({ key: 'theory-review', title: `Week review · theory & secrets · ${topics.length}`, sub: !forHer && ctx.preview ? `в учня відкриється ${fmtEn(w.end)} · ви бачите заздалегідь` : open ? 'кожна тема ще раз — і чесна позначка ✓ / ↻ / ?' : `відкриється ${fmtEn(w.end)} — в останній день тижня (або коли все інше зроблено)`, n: topics.length, done, to: open ? `/review-week?w=${w.n}` : '', min: (topics.length - done) * 3 })
  }
  // 9. the mock test of the week in the app: a must-do, highlighted (official PDF tests are optional — see optionalTests)
  for (const x of weekTests(w.n)) {
    if (x.kind !== 'app') continue
    const exam = x.set.exam
    const ok = weekTestDone(x, ctx.results ?? [], attempts)
    rows.push({ key: `mock-${exam}`, star: true, title: `★ ${exam === 'en' ? 'English' : 'GAP'} mock test`, sub: `обов’язковий · ${exam === 'en' ? '60 хв · 60 завдань' : '80 хв · 54 завдання'} · як справжній іспит`, n: 1, done: ok ? 1 : 0, to: `/train/mock/${exam}`, min: ok ? 0 : exam === 'en' ? 60 : 80 })
  }
  // 10. the official SCIO test (PDF) of the week: getting to know the real test is part of the programme
  for (const t of OFFICIAL_TESTS.filter((x) => x.week === w.n)) {
    const ok = pdfDone(t.id, attempts)
    rows.push({ key: `pdf-${t.exam}`, pdf: true, title: `📄 ${t.title}`, sub: `офіційний тест SCIO · ${t.audio ? 'PDF + аудіо' : 'PDF'} · чек-лист і самоаналіз`, n: 1, done: ok ? 1 : 0, to: `/train/pdf/${t.id}`, min: ok ? 0 : 35 })
  }
  // any topic of the week not attached to a task yet (safety net): a quiet row at the end
  const rest = topics.filter((t) => !used.has(t.id)).map((t) => topicSub(t.id)!).filter(Boolean)
  if (rest.length) {
    const done = rest.filter((x) => x.state === 'done').length
    rows.push({ key: 'theory-rest', title: 'More secrets & theory', sub: `${rest.length} topics`, n: rest.length, done, to: rest.find((x) => x.state !== 'done')?.to ?? rest[0].to, min: theoryMin(rest), subs: rest })
  }
  return rows
}

/** Everything Today needs: the rows, the daily words, and today's suggestion. */
/** A student who prepares only for one test does not see the other test's rows. */
const EN_ROW = (k: string) => k === 'mock-en' || k === 'pdf-en' || k === 'wf' || k === 'workout' || k.startsWith('gr-') || ['listening', 'reading', 'gaptext', 'sentencegap'].includes(k)
export const rowFitsTests = (key: string, tests: Tests) => tests === 'both' || (tests === 'en' ? key !== 'gap' && key !== 'mock-gap' && key !== 'pdf-gap' : !EN_ROW(key))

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
  const games = useGames(sid)
  const access = useAccess(sid, profile!.role === 'teacher')
  const results = useLocalResults(sid)
  const week = currentWeek(today, settings.attempt2) ?? getWeeks(settings.attempt2).find((w) => w.start > today) ?? null
  const tests = readInfo(settings)?.tests ?? 'both'
  const plans = readTodoPlan(settings)
  const rows = applyTodoPlan((week ? buildWeekTodo(week, { attempts, marks, today, packs: planOf(settings).packs, perDay: perDayOf(settings), progress: map, results }) : []).filter((r) => rowFitsTests(r.key, tests)), plans, week?.n ?? 0)

  // daily words
  const portion = dailyPortion(sid, today, logs, perDayOf(settings))
  const queue = buildQueue({ set: 'today', words: withDict(words, map), map, today, weekN: week?.n ?? null, newLeftToday: portion.left, isOpen: access.isOpen })
  const reviews = queue.filter((q) => q.kind !== 'new').length
  // GAP maths words of the day (from week 5): part of the daily words
  const maths = mathWordsToday(map, today, settings.attempt2, tests).length
  const wordsDone = portion.left === 0 && reviews === 0 && maths === 0

  // today's suggestion: the rest of the week spread over the days left (what was done today counts)
  const daysLeft = week ? Math.max(1, daysBetween(today > week.start ? today : week.start, week.end) + 1) : 1
  const doneTodayMin = attempts.filter((a) => a.day === today).length * 1.5 + [...marks.values()].filter((m) => !m.topic.startsWith('~t:') && m.last_seen?.slice(0, 10) === today).length * 5
  const leftMin = rows.reduce((m, r) => m + r.min, 0)
  // tasks for today: the rest of the week spread over the days left, 20–45 min (plus words and games below)
  const daily = Math.min(45, Math.max(20, (leftMin + doneTodayMin) / daysLeft))
  let budget = daily - doneTodayMin
  for (const r of rows) {
    if (r.done >= r.n || !r.to || r.teacher === 'down') continue // left for later by the teacher: not today
    if (r.teacher === 'start') { r.today = true; budget -= Math.max(10, r.min); continue } // the teacher's “start here”
    if (budget <= 0 || r.key.startsWith('mock-') || r.key.startsWith('pdf-')) continue // mock tests are planned separately; locked rows (e.g. the workout before the last day) are not suggested
    r.today = true
    budget -= Math.max(10, r.min)
  }
  const todayRows = rows.filter((r) => r.today)
  // games: the recommended 15 minutes a day, minus what was already played today
  const playedToday = games.filter((g) => g.day === today).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0)
  // left until the daily 15 min (rounded up: 14.9 min is not “done”)
  const gamesLeft = playedToday >= NORM.gamesDaily ? 0 : Math.max(1, Math.ceil(NORM.gamesDaily - playedToday))
  // tasks part = today's share of the week (not the whole of the two biggest rows)
  const todayMin = Math.min(Math.max(0, daily - doneTodayMin), todayRows.reduce((m, r) => m + r.min, 0)) + (wordsDone ? 0 : NORM.wordsDaily) + gamesLeft
  const next = rows.find((r) => r.key === startKey(rows)) ?? null

  // what is left from weeks that are over: shown as one row in the to-do list
  const missed = week ? planStatus({ today, attempt1: settings.attempt1, attempt2: settings.attempt2, packs: planOf(settings).packs, maths: mathsOn(settings), perDay: perDayOf(settings), attempts, progress: map, marks, results: [] }).missed.filter((i) => i.week < week.n && (tests === 'both' || (tests === 'en' ? !i.key.includes('-gap-') : i.key.includes('-gap-') || i.key.endsWith('-theory')))) : []
  // the mock tests of past weeks she has not done: in the same “from past weeks” list
  if (week) missed.push(...missedMocks(week.n, results, attempts, tests))
  // official PDF tests: optional, suggested (all of them from week 9); the in-app mocks: how many of the programme are done
  const optional = week && week.n >= 9 ? optionalTests(week.n, results, attempts, tests) : []
  const mocks = { done: SEALED_SETS.filter((x) => (tests === 'both' || tests === x.exam) && setUsed(x, attempts)).length, total: SEALED_SETS.filter((x) => tests === 'both' || tests === x.exam).length }
  // any week of the programme, for browsing back (and ahead): the same rows as she would see that week
  const allWeeks = getWeeks(settings.attempt2).filter((x) => x.phase === 1 && x.n >= 1 && x.n <= 8)
  const rowsFor = (wk: Week) => applyTodoPlan(buildWeekTodo(wk, { attempts, marks, today, packs: planOf(settings).packs, perDay: perDayOf(settings), progress: map, results }).filter((r) => rowFitsTests(r.key, tests)), plans, wk.n)
  return { week, rows, next, missed, optional, mocks, allWeeks, rowsFor, isOpen: access.isOpen, todayRows, gamesLeft, gamesPlayed: Math.floor(playedToday), todayMin: todayRows.length || !wordsDone || gamesLeft ? round5(todayMin) : 0, words: { portion, reviews, maths, done: wordsDone, newLeft: queue.filter((q) => q.kind === 'new').length }, sid, today }
}

/** Official SCIO tests (PDF): optional. The ones of this week; from week 9 on, all of them not done yet. */
export function optionalTests(weekN: number, results: TestResult[], attempts: ItemAttempt[], tests: Tests) {
  const fits = (e: 'en' | 'gap') => tests === 'both' || tests === e
  const list = weekN >= 9
    ? OFFICIAL_TESTS.filter((t) => !t.note?.startsWith('Extra') && !t.url.includes('online') && t.week <= 11)
    : weekTests(weekN).flatMap((x) => (x.kind === 'pdf' ? [x.test] : []))
  const rows = list.filter((t) => fits(t.exam)).map((t) => ({ id: t.id, title: t.title, to: `/train/pdf/${t.id}`, done: weekTestDone({ kind: 'pdf', test: t }, results, attempts) }))
  if (rows.length) return rows
  // a week without its own official test: suggest the nearest one not done yet (just one, it is optional)
  const next = [...OFFICIAL_TESTS].filter((t) => fits(t.exam) && !t.url.includes('online')).sort((a, b) => a.week - b.week)
    .find((t) => !weekTestDone({ kind: 'pdf', test: t }, results, attempts))
  return next ? [{ id: next.id, title: next.title, to: `/train/pdf/${next.id}`, done: false }] : []
}
