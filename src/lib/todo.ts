import { useSession } from '../app/session'
import { typeById } from './taskTypes'
import { readInfo, type Tests } from './info'
import { useAccess, useAllWords, useAttempts, useLogs, useProgressMap, useSettings, useTheoryMarks, useToday } from './hooks'
import { WF_GROUPS, type WfGroup } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { wfById } from './items'
import { attemptedBetween, latestByItem } from './practice'
import { currentWeek, getWeeks, type Week } from './program'
import { daysBetween } from './dates'
import { theoryTopics } from './theory'
import { planStatus } from './progress'
import { SECRETS } from '../content/secrets'
import { SECTIONS, sectionItems, shelfUnits, unitState, type Unit } from './sections'
import { dailyPortion } from './dailyWords'
import { buildQueue } from './queue'
import type { ItemAttempt, TheoryMark } from './types'

/* The week as a to-do list: every task of the week once, in the recommended order
   (theory first, then practice), plus a daily “5 words”. Each row knows how far it is,
   where to open it, and roughly how many minutes are left — used to suggest
   “today ≈ 30 min” without taking away the freedom to work ahead. */

export type RowState = 'todo' | 'doing' | 'done'
/** Ukrainian plural: 1 запис · 2 записи · 5 записів */
export const pl = (n: number, f: [string, string, string]) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? f[0] : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? f[1] : f[2] }
const CTA = (done: number, n: number) => (done >= n ? 'Повторити' : done ? 'Продовжити' : 'Почати')

export interface SubRow { key: string; title: string; state: RowState; to: string; cta: string; tag?: string; secret?: boolean }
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

  // secrets and theory live inside the task they explain (read right before practising)
  const topics = theoryTopics().filter((t) => t.week === w.n)
  const used = new Set<string>()
  const topicSub = (id: string): SubRow | null => {
    const t = topics.find((x) => x.id === id)
    if (!t) return null
    used.add(id)
    const m = marks.get(t.id)
    const state: RowState = m?.status === 'got' ? 'done' : m?.views ? 'doing' : 'todo'
    return { key: t.id, title: `${t.kind === 'secret' ? '💡 Секретик' : '📘 Теорія'} · ${t.kind === 'secret' ? t.ua : t.title}`, state, to: t.to, cta: state === 'done' ? 'Повторити' : state === 'doing' ? 'Позначити' : 'Читати', secret: true }
  }
  const secretsFor = (types: string[]) => SECRETS.filter((x) => x.types.some((ty) => types.includes(ty))).map((x) => topicSub(`secret:${x.id}`)).filter((x): x is SubRow => !!x)
  const theoryMin = (subs: SubRow[]) => subs.filter((x) => x.secret && x.state !== 'done').length * 2

  // 2. word formation
  const g = (Object.keys(WF_GROUPS) as WfGroup[]).find((k) => WF_GROUPS[k].week === w.n)
  if (g && hw.wordBuilding > 0) {
    const n = hw.wordBuilding
    const done = Math.min(n, attemptedBetween(attempts, w.start, w.end, (a) => wfById(a.item_id)?.group === g))
    // theory first, then the secret, then practice
    const subs = [topicSub(`wf:${g}`), ...secretsFor(['en_word_formation'])].filter((x): x is SubRow => !!x)
    subs.push({ key: 'wf-practice', title: `✍️ Вправи · ${n} ${pl(n, ['речення', 'речення', 'речень'])}`, state: rowState({ n, done }), to: `/train/wf?group=${g}`, cta: CTA(done, n) })
    rows.push({ key: 'wf', title: `Словотвір · ${WF_GROUPS[g].ua}`, sub: `${n} ${pl(n, ['речення', 'речення', 'речень'])}`, n, done, to: `/train/wf?group=${g}`, min: 0.6 * (n - done) + theoryMin(subs), subs })
  }

  // 3. grammar topics
  for (const t of GRAMMAR.filter((x) => x.week === w.n)) {
    const n = Math.min(8, t.items.length)
    const done = Math.min(n, distinct(t.items.map((i) => i.id)))
    const rule = topicSub(`gr:${t.id}`)
    const subs = rule ? [rule, { key: `gr-${t.id}-practice`, title: `✍️ Вправи · ${n} ${pl(n, ['вправа', 'вправи', 'вправ'])}`, state: rowState({ n, done }), to: `/train/grammar/${t.id}/practice`, cta: CTA(done, n) }] : undefined
    rows.push({ key: `gr-${t.id}`, title: `Граматика · ${t.title}`, sub: 'правило + 8 вправ', n, done, to: `/train/grammar/${t.id}`, min: 0.8 * (n - done) + (done ? 0 : 3), subs })
  }

  // 4. texts and recordings: one row per section, the week's texts inside
  const unitSub = (u: Unit): SubRow => {
    const st = unitState(u, last)
    const answered = u.items.every((i) => last.has(i.id))
    const state: RowState = st.state === 'done' || answered ? 'done' : st.state === 'doing' ? 'doing' : 'todo'
    return { key: u.key, title: u.title, state, to: u.to, cta: st.state === 'new' ? 'Почати' : st.state === 'doing' && !answered ? 'Продовжити' : 'Повторити' }
  }
  const textRow = (id: string, title: string, sub: string, perQ: number) => {
    const sec = SECTIONS.find((x) => x.id === id)
    if (!sec) return
    const withShelf = sec.shelves.flatMap((sh) => shelfUnits(sh).filter((u) => u.week === w.n).map((u) => ({ u, sh })))
    if (!withShelf.length) return
    const units = withShelf.map((x) => x.u)
    const taskSubs = withShelf.map(({ u, sh }) => ({ ...unitSub(u), tag: sec.shelves.length > 1 ? (sh.key === 'long' ? 'long' : 'short') : undefined }))
    const secretSubs = secretsFor(sec.shelves.map((sh) => sh.type))
    const done = taskSubs.filter((x) => x.state === 'done').length
    const left = units.filter((_, k) => taskSubs[k].state !== 'done').reduce((m, u) => m + u.items.length * perQ, 0)
    const subs = [...secretSubs, ...taskSubs]
    rows.push({ key: id, title: `${title} · ${units.length} ${pl(units.length, sub.split('|') as [string, string, string])}`, sub: '', n: units.length, done, to: (taskSubs.find((x) => x.state !== 'done') ?? taskSubs[0]).to, min: left + theoryMin(subs), subs })
  }
  textRow('listening', 'Аудіювання', 'запис|записи|записів', 1.7)
  textRow('reading', 'Читання', 'текст|тексти|текстів', 1.6)
  textRow('gaptext', 'Тексти з пропусками', 'текст|тексти|текстів', 1)

  // 5. sentence gap (single tasks)
  const sg = SECTIONS.find((s) => s.id === 'sentencegap')
  const sgItems = sg ? sectionItems(sg).filter((i) => i.week === w.n) : []
  if (sgItems.length) {
    const done = distinct(sgItems.map((i) => i.id))
    const sec2 = secretsFor(['en_sentence_gap'])
    const subs = sec2.length ? [...sec2, { key: 'sg-practice', title: `✍️ Вправи · ${sgItems.length} ${pl(sgItems.length, ['речення', 'речення', 'речень'])}`, state: rowState({ n: sgItems.length, done }), to: `/train/drill/en_sentence_gap?week=${w.n}`, cta: CTA(done, sgItems.length) }] : undefined
    rows.push({ key: 'sentencegap', title: 'Пропуски в реченнях', sub: `${sgItems.length} ${pl(sgItems.length, ['речення', 'речення', 'речень'])}`, n: sgItems.length, done, to: `/train/drill/en_sentence_gap?week=${w.n}`, min: 1 * (sgItems.length - done), subs })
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
      subs.push({ key: s.id, title: `${typeById(s.id)?.ua ?? s.title} · ${cap}`, state, to: units[0]?.to ?? `/train/c/gap`, cta: state === 'done' ? 'Повторити' : state === 'doing' ? 'Продовжити' : 'Почати' })
    }
    const gsec = secretsFor(gapSecs.flatMap((x) => x.shelves.map((sh) => sh.type)))
    rows.push({ key: 'gap', title: `GAP · ${gapSecs.map((s) => (typeById(s.id)?.ua ?? s.title).toLowerCase()).join(' і ')}`, sub: `${n} ${pl(n, ['завдання', 'завдання', 'завдань'])}`, n, done, to: (subs.find((x) => x.state !== 'done') ?? subs[0]).to, min: 1.2 * (n - done) + theoryMin(gsec), subs: [...gsec, ...subs] })
  }

  // 7. strategy games
  for (const x of STRATEGY.filter((s) => s.week === w.n)) {
    const done = Math.min(10, attempts.filter((a) => a.context === x.ctx).length)
    const general = topics.filter((t) => t.kind === 'secret' && !used.has(t.id) && SECRETS.find((z) => `secret:${z.id}` === t.id)?.types.length === 0).map((t) => topicSub(t.id)!).filter(Boolean)
    const subs = general.length ? [...general, { key: `${x.key}-play`, title: `🎯 ${x.label} · 10 завдань`, state: rowState({ n: 10, done }), to: x.to, cta: CTA(done, 10) }] : undefined
    rows.push({ key: x.key, title: x.label, sub: '10 завдань · стратегія', n: 10, done, to: x.to, min: 1 * (10 - done) + (subs ? theoryMin(subs) : 0), subs })
  }
  // any topic of the week not attached to a task yet (safety net): a quiet row at the end
  const rest = topics.filter((t) => !used.has(t.id)).map((t) => topicSub(t.id)!).filter(Boolean)
  if (rest.length) {
    const done = rest.filter((x) => x.state === 'done').length
    rows.push({ key: 'theory-rest', title: 'Ще секретики й теорія', sub: `${rest.length} ${pl(rest.length, ['тема', 'теми', 'тем'])}`, n: rest.length, done, to: rest.find((x) => x.state !== 'done')?.to ?? rest[0].to, min: theoryMin(rest), subs: rest })
  }
  return rows
}

/** Everything Today needs: the rows, the daily words, and today's suggestion. */
/** A student who prepares only for one test does not see the other test's rows. */
const EN_ROW = (k: string) => k === 'wf' || k.startsWith('gr-') || ['listening', 'reading', 'gaptext', 'sentencegap'].includes(k)
export const rowFitsTests = (key: string, tests: Tests) => tests === 'both' || (tests === 'en' ? key !== 'gap' : !EN_ROW(key))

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
  const tests = readInfo(settings)?.tests ?? 'both'
  const rows = (week ? buildWeekTodo(week, { attempts, marks }) : []).filter((r) => rowFitsTests(r.key, tests))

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

  // what is left from weeks that are over: shown as one row in the to-do list
  const missed = week ? planStatus({ today, attempt1: settings.attempt1, attempt2: settings.attempt2, attempts, progress: map, marks, results: [] }).missed.filter((i) => i.week < week.n && (tests === 'both' || (tests === 'en' ? !i.key.includes('-gap-') : i.key.includes('-gap-') || i.key.endsWith('-theory')))) : []
  return { week, rows, next, missed, todayRows, todayMin: todayRows.length || !wordsDone ? round5(todayMin) : 0, words: { portion, reviews, done: wordsDone, newLeft: queue.filter((q) => q.kind === 'new').length }, sid, today }
}
