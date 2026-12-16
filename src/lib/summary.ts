import { statKey } from './items'
import { typeById } from './taskTypes'
import type { planStatus, ProgressInput } from './progress'
import { NORM } from './norms'
import { GRAMMAR } from '../content/grammar'
import { missedMocks, weekTests, weekTestDone } from './mock'
import { theoryTopics } from './theory'

/* “Your week in short”: a quick look at the current programme week (Monday → today) — regularity, words, the sections of the test,
   the mock test, games, theory. Short lines: “going well” and “worth more attention”. The same facts for the
   student (as advice) and for the teacher (as a report). */

export interface SummaryExtra {
  logs: Array<{ day: string; action: string; created_at?: string; word_id?: string }>
  games: Array<{ day: string; game?: string; duration_s?: number }>
  customCount: number
  /** word-workout progress marks: only their time counts */
  workout?: Array<{ item_id: string; day: string; time_ms: number }>
  /** the student prepares for GAP too */
  gap?: boolean
}
/** parent: the teacher's short facts, worded for the parents' report */
export type Who = 'student' | 'teacher' | 'parent'
export interface Line { area: string; text: string }

const DAY = 86_400_000
const minus = (day: string, n: number) => new Date(Date.parse(day) - n * DAY).toISOString().slice(0, 10)
const pc = (x: number) => `${Math.round(x * 100)}%`
const WD = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

/** Areas of the test and which task types belong to them. */
const AREAS: Array<{ area: string; match: (k: string) => boolean; tip: string }> = [
  { area: 'Аудіювання', match: (k) => k === 'en_listening', tip: 'Library → Listening' },
  { area: 'Читання', match: (k) => k === 'en_long_text' || k === 'en_short_texts', tip: 'Library → Reading' },
  { area: 'Тексти й речення з пропусками', match: (k) => k === 'en_gap_text' || k === 'en_sentence_gap', tip: 'Library → Gap texts' },
  { area: 'Граматика', match: (k) => k.startsWith('grammar:'), tip: 'Library → Grammar' },
  { area: 'Словотвір', match: (k) => k === 'en_word_formation', tip: 'Library → Word formation' },
  { area: 'GAP', match: (k) => k.startsWith('gap_'), tip: 'Library → GAP' },
]

/** Days since the last game (Infinity if never). */
export function daysSinceGame(games: Array<{ day: string }>, today: string): number {
  const last = games.map((g) => g.day).sort().pop()
  return last ? Math.round((Date.parse(today) - Date.parse(last)) / DAY) : Infinity
}

export function weekSummary(input: ProgressInput, extra: SummaryExtra | undefined, plan: ReturnType<typeof planStatus>, who: Who) {
  /* Short on purpose: one line per point, at most a handful. What she skipped goes in ONE line; only the weakest
     place is named; details live in Library and (for the teacher) in Activity. */
  const T = (s: string, t: string) => (who === 'student' ? s : t)
  // the window is the CURRENT programme week (Monday → today), not the last 7 days: on Tuesday it is two days
  const nowRow = plan.rows.find((r) => input.today >= r.w.start && input.today <= r.w.end)
  const now = nowRow?.w
  const weekAgo = now ? now.start : minus(input.today, 6)
  const DAYS_UA = ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
  const dayName = (d: string) => DAYS_UA[new Date(d + 'T12:00:00Z').getUTCDay()]
  const recent = input.attempts.filter((a) => a.day >= weekAgo && !a.item_id.startsWith('ww:'))
  const good: Line[] = [], work: Line[] = []
  const G = (area: string, text: string) => good.push({ area, text })
  const W = (area: string, text: string) => work.push({ area, text })

  // regularity: any work counts (cards, tasks, games, the word workout, theory). Today counts only once she has
  // started — just after midnight the window is the last 7 full days, so a new day is not read as a missed one.
  if (extra) {
    const active = new Set<string>([
      ...input.attempts.map((a) => a.day), ...extra.logs.map((l) => l.day), ...extra.games.map((g) => g.day),
      ...(extra.workout ?? []).map((w) => w.day), ...[...input.marks.values()].map((m) => (m.last_seen ?? '').slice(0, 10)),
    ])
    // the days of this week so far; today counts only once she has started
    const end = active.has(input.today) ? input.today : minus(input.today, 1)
    const days: string[] = []
    for (let d = weekAgo; d <= end; d = minus(d, -1)) days.push(d)
    const missed = days.filter((d) => !active.has(d))
    if (days.length) {
      if (!missed.length) G('Регулярність', `без пропусків — ${days.length} з ${days.length} ${days.length === 1 ? 'дня' : 'днів'} тижня.`)
      else W('Регулярність', T(`пропущено: ${missed.map(dayName).join(', ')} (${days.length - missed.length} з ${days.length}). Краще 15 хв щодня, ніж година раз на тиждень.`, `пропущено: ${missed.map(dayName).join(', ')} (${days.length - missed.length} з ${days.length} днів).`))
    }
  }

  // words: new words this week against her pace
  if (extra) {
    const perDay = input.perDay ?? 5
    // new = a word learned (or marked “I know it”) for the first time this week — not the same word learned again
    const first = new Map<string, string>()
    extra.logs.forEach((l, k) => { const id = l.word_id ?? `#${k}`; if ((l.action === 'learned' || l.action === 'know') && (!first.has(id) || l.day < first.get(id)!)) first.set(id, l.day) })
    const learned = [...first.values()].filter((d) => d >= weekAgo && d <= input.today).length
    const daysSoFar = Math.max(1, Math.round((Date.parse(input.today) - Date.parse(weekAgo)) / DAY) + 1)
    const norm = perDay * Math.min(7, daysSoFar)
    if (learned >= norm * 0.8) G('Слова', `${learned} нових цього тижня.`)
    else W('Слова', T(`${learned} нових — трохи менше норми (≈ ${norm} на цей день тижня).`, `${learned} нових із ≈ ${norm} на цей день тижня.`))
  }

  // the sections of the test: skipped ones in one line; strong ones in one line; the weakest place named
  const byKey = new Map<string, { c: number; w: number }>()
  for (const a of recent) {
    if (a.skipped) continue
    const k = statKey(a.item_id); const r = byKey.get(k) ?? { c: 0, w: 0 }
    if (a.correct) r.c++; else r.w++
    byKey.set(k, r)
  }
  const skipped: string[] = [], strong: string[] = []
  let weakest: { area: string; p: number; part: string } | null = null
  for (const ar of AREAS) {
    if (ar.area === 'GAP' && extra && extra.gap === false) continue
    const keys = [...byKey.entries()].filter(([k]) => ar.match(k))
    const c = keys.reduce((n, [, r]) => n + r.c, 0), w = keys.reduce((n, [, r]) => n + r.w, 0)
    if (c + w < 3) { skipped.push(ar.area.toLowerCase()); continue }
    const p = c / (c + w)
    if (p >= 0.7) { strong.push(`${ar.area.toLowerCase()} ${pc(p)}`); continue }
    const wk = keys.filter(([, r]) => r.c + r.w >= 2).map(([k, r]) => ({ k, p: r.c / (r.c + r.w) })).sort((x, y) => x.p - y.p)[0]
    const part = wk && keys.length > 1 ? (wk.k.startsWith('grammar:') ? GRAMMAR.find((g) => g.id === wk.k.slice(8))?.title ?? '' : typeById(wk.k)?.ua.replace(/\s\d.*$/, '') ?? '') : ''
    if (!weakest || p < weakest.p) weakest = { area: ar.area, p, part }
  }
  if (strong.length) G('Добре йде', strong.join(', ') + '.')
  if (weakest) W('Найбільше помилок', T(`${weakest.area.toLowerCase()}${weakest.part ? ` · ${weakest.part}` : ''} (${pc(weakest.p)}). Повтори їх у «Підтягнути».`, `${weakest.area.toLowerCase()}${weakest.part ? ` · ${weakest.part}` : ''} (${pc(weakest.p)}).`))
  if (skipped.length) W('Майже не було', T(`${skipped.join(', ')}. Кожен розділ дає бали — не пропускай.`, `${skipped.join(', ')}.`))

  // the mock test (in the app) and the official SCIO test (PDF) of the week; a missed mock of a past week too
  if (now) {
    const tests = weekTests(now.n).filter((x) => extra?.gap !== false || (x.kind === 'app' ? x.set.exam : x.test.exam) === 'en')
    const app = tests.filter((x) => x.kind === 'app'), pdf = tests.filter((x) => x.kind === 'pdf')
    const appLeft = app.filter((x) => !weekTestDone(x, input.results, input.attempts)).length
    const pdfLeft = pdf.filter((x) => !weekTestDone(x, input.results, input.attempts)).length
    const past = missedMocks(now.n, input.results, input.attempts, extra?.gap === false ? 'en' : 'both')
    if (appLeft) W('Пробний тест', `ще не пройдено${appLeft > 1 ? ` (${appLeft})` : ''}.`)
    else if (app.length) G('Пробний тест', 'пройдено ✓')
    if (past.length) W('Пробний тест з минулого тижня', `ще не пройдено (${past.map((m) => `Week ${m.week}`).join(', ')}).`)
    if (pdfLeft) W('Офіційний тест SCIO', 'ще не опрацьовано.')
    else if (pdf.length) G('Офіційний тест SCIO', 'опрацьовано ✓')
  }

  // games
  if (extra) {
    const gm = Math.round(extra.games.filter((g) => g.day >= weekAgo).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0))
    const rec = NORM.gamesDaily * Math.min(7, Math.max(1, Math.round((Date.parse(input.today) - Date.parse(weekAgo)) / DAY) + 1))
    if (gm >= rec * 0.5) G('Ігри', `≈ ${gm} хв.`)
    else W('Ігри', T(`≈ ${gm} хв цього тижня — замало (норма ${NORM.gamesDaily} хв на день).`, `≈ ${gm} хв із ${rec}.`))
  }

  // theory of the current week
  const theoryLeft = nowRow?.items.find((i) => i.key.endsWith('-theory'))
  if (who === 'parent') {
    if (theoryLeft?.target) (theoryLeft.done >= theoryLeft.target ? G : W)('Теорія тижня', `опрацьовано ${theoryLeft.done} з ${theoryLeft.target}.`)
    const hard = now ? theoryTopics().filter((t) => t.week <= now.n && ['review', 'lost'].includes(input.marks.get(t.id)?.status ?? '')).length : 0
    if (hard) W('Теорія', `${hard === 1 ? 'з однієї теми' : `з ${hard} тем`} виникли труднощі, повернемося до ${hard === 1 ? 'неї' : 'них'} на занятті.`)
  } else if (theoryLeft && theoryLeft.done < theoryLeft.target) W('Теорія тижня', `опрацьовано ${theoryLeft.done} з ${theoryLeft.target}.`)

  const tooEarly = recent.length < 4 && !(extra && extra.logs.some((l) => l.day >= weekAgo))
  const emptyGood = tooEarly
    ? T('Цього тижня ще мало зроблено — успіхи з’являться після перших завдань.', 'Цього тижня ще замало відповідей.')
    : T('Поки нічого не виділяється.', 'Поки нічого не виділяється.')
  return { good, work, emptyGood, emptyWork: T('Усе рівно — так тримати.', 'Усе за планом.') }
}
