import { statKey } from './items'
import { typeById } from './taskTypes'
import type { planStatus, ProgressInput } from './progress'
import { NORM } from './norms'
import { GRAMMAR } from '../content/grammar'
import { missedMocks, weekTests, weekTestDone } from './mock'
import { theoryTopics } from './theory'
import { everLearned } from './stats'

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
/** sub: a short grey note under the line (context: the whole course, the norm, what is ahead) */
export interface Line { area: string; text: string; sub?: string }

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

export function weekSummary(input: ProgressInput, extra: SummaryExtra | undefined, plan: ReturnType<typeof planStatus>, _who: Who) {
  /* ONE text for the student, the teacher and the parents' report — open, no hidden facts, worded so that all three
     understand it. Short: one line per point; a grey note under a line gives the context. The window is the CURRENT
     programme week (Monday → today): on Tuesday it is two days, and norms are counted for the days so far. */
  const nowRow = plan.rows.find((r) => input.today >= r.w.start && input.today <= r.w.end)
  const now = nowRow?.w
  const weekStart = now ? now.start : minus(input.today, 6)
  const dayN = Math.min(7, Math.max(1, Math.round((Date.parse(input.today) - Date.parse(weekStart)) / DAY) + 1))
  const early = dayN <= 4 // early in the week: “not yet”, not “almost none”
  const recent = input.attempts.filter((a) => a.day >= weekStart && !a.item_id.startsWith('ww:') && !a.item_id.startsWith('pdf:'))
  const good: Line[] = [], work: Line[] = []
  const G = (area: string, text: string, sub?: string) => good.push(sub ? { area, text, sub } : { area, text })
  const W = (area: string, text: string, sub?: string) => work.push(sub ? { area, text, sub } : { area, text })

  // the days of the week with any work (cards, tasks, games, the workout, theory); today counts once work has started
  let counted: string[] = []
  if (extra) {
    const active = new Set<string>([
      ...input.attempts.map((a) => a.day), ...extra.logs.map((l) => l.day), ...extra.games.map((g) => g.day),
      ...(extra.workout ?? []).map((w) => w.day), ...[...input.marks.values()].map((m) => (m.last_seen ?? '').slice(0, 10)),
    ])
    const todayActive = active.has(input.today)
    for (let d = weekStart; d <= input.today; d = minus(d, -1)) if (d < input.today || todayActive) counted.push(d)
    const missed = counted.filter((d) => !active.has(d))
    const head = `${dayN}-й день тижня з 7`
    const todayNote = todayActive ? 'сьогодні заняття вже було' : 'сьогодні заняття ще попереду'
    if (!counted.length) { /* Monday before the first task: nothing to say yet */ }
    else if (!missed.length) G('Регулярність', `${head}: заняття щодня, без пропусків.`, todayNote)
    else W('Регулярність', `${head}: пропущено ${missed.map((d) => WD[new Date(d + 'T12:00:00Z').getUTCDay()]).join(', ')}.`, `заняття було ${counted.length - missed.length} з ${counted.length} ${counted.length === 1 ? 'дня' : 'днів'} · ${todayNote}`)
  }
  const daysSoFar = Math.max(1, counted.length || dayN)

  // the week before (7 days before this week's start): to say whether things go up or down
  const prevStart = minus(weekStart, 7), prevEnd = minus(weekStart, 1)
  const hadPrev = !!extra && [...extra.logs, ...extra.games, ...input.attempts].some((x) => x.day >= prevStart && x.day <= prevEnd)
  /** “more than last week (≈ 7) ↗ — keep it up” / “less than last week (≈ 14) ↘” / “as last week”; nothing without a last week */
  const trend = (cur: number, prev: number, fmt: (x: number) => string) => {
    if (!hadPrev || (cur < 0.5 && prev < 0.5)) return ''
    if (cur > prev * 1.15 && cur - prev >= 1) return `більше, ніж минулого тижня (${fmt(prev)}) ↗`
    if (cur < prev * 0.85 && prev - cur >= 1) return `менше, ніж минулого тижня (${fmt(prev)}) ↘`
    return `приблизно як минулого тижня (${fmt(prev)})`
  }

  // words: new this week (first time learned or “I know it”) against the pace; the whole course in grey
  if (extra) {
    const perDay = input.perDay ?? 5
    const first = new Map<string, string>()
    extra.logs.forEach((l, k) => { const id = l.word_id ?? `#${k}`; if ((l.action === 'learned' || l.action === 'know') && (!first.has(id) || l.day < first.get(id)!)) first.set(id, l.day) })
    const learned = [...first.values()].filter((d) => d >= weekStart && d <= input.today).length
    const norm = perDay * Math.min(7, daysSoFar)
    const packs = input.packs ?? []
    const total = packs.reduce((n, p) => n + (p.goal ?? p.words.length), 0)
    const ever = [...input.progress.values()].filter((p) => everLearned(p)).length
    const prevLearned = [...first.values()].filter((d) => d >= prevStart && d <= prevEnd).length
    const perDayNow = learned / daysSoFar, perDayPrev = prevLearned / 7
    const tr = trend(perDayNow, perDayPrev, (x) => `≈ ${Math.round(x * 10) / 10} на день`)
    const sub = [total ? `усього за курс вивчено ${Math.min(ever, total)} з ${total}` : '', tr ? `у середньому ≈ ${Math.round(perDayNow * 10) / 10} на день — ${tr}` : ''].filter(Boolean).join(' · ') || undefined
    if (learned >= norm * 0.8) G('Слова', `${learned} нових цього тижня.`, sub)
    else W('Слова', `${learned} нових цього тижня, а за планом на цей день ≈ ${norm} (по ${perDay} на день)${tr.endsWith('↗') ? ' — але темп росте ↗' : ''}.`, sub)
  }

  // the sections of the test: strong ones in one line, the weakest place named, the ones not done yet in one line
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
  if (strong.length) G('Добре йде', strong.join(', ') + '.', 'частка правильних відповідей цього тижня')
  if (weakest) W('Найбільше помилок', `${weakest.area.toLowerCase()}${weakest.part ? ` · ${weakest.part}` : ''} (${pc(weakest.p)} правильних).`, 'ці завдання чекають у «Підтягнути»')
  if (skipped.length) W(early ? 'Поки що не було' : 'Майже не було', `${skipped.join(', ')}.`, early ? `попереду ще ${7 - dayN} ${7 - dayN === 1 ? 'день' : 7 - dayN < 5 ? 'дні' : 'днів'} тижня` : 'кожен розділ тесту дає бали')

  // the mock test (in the app), a missed mock of a past week, and the official SCIO test (PDF) of the week
  if (now) {
    const tests = weekTests(now.n).filter((x) => extra?.gap !== false || (x.kind === 'app' ? x.set.exam : x.test.exam) === 'en')
    const examName = (e: string) => (e === 'en' ? 'English' : 'GAP')
    for (const x of tests) {
      const done = weekTestDone(x, input.results, input.attempts)
      if (x.kind === 'app') (done ? G : W)(`Пробний тест ${examName(x.set.exam)}`, done ? 'пройдено ✓' : 'поки що не пройдено.', done ? undefined : 'обов’язковий, у застосунку · 60–80 хв без перерви')
      else (done ? G : W)(`Офіційний тест SCIO · ${examName(x.test.exam)}`, done ? 'опрацьовано ✓' : 'за планом цього тижня — поки що не опрацьовано.', done ? undefined : 'справжній тест SCIO (PDF): знайомство з форматом і самоаналіз')
    }
    for (const m of missedMocks(now.n, input.results, input.attempts, extra?.gap === false ? 'en' : 'both')) {
      W(`Пробний тест ${m.key.includes('-gap-') ? 'GAP' : 'English'} · Week ${m.week}`, 'поки що не пройдено.', 'обов’язковий, лишився з минулого тижня')
    }
  }

  // games: minutes a day this week against the recommended minimum
  if (extra) {
    const gm = extra.games.filter((g) => g.day >= weekStart && g.day <= input.today).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0)
    const avg = Math.round(gm / daysSoFar)
    const gp = extra.games.filter((g) => g.day >= prevStart && g.day <= prevEnd).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0)
    const tr = trend(avg, Math.round(gp / 7), (x) => `≈ ${x} хв`)
    const sub = `рекомендовано щонайменше ${NORM.gamesDaily} хв щодня — ігри закріплюють слова`
    // the trend is said in the line itself: better — praise it, worse — say so
    if (avg >= NORM.gamesDaily) G('Ігри', `≈ ${avg} хв на день ✓${tr ? ` — ${tr}` : ''}.`, sub)
    else W('Ігри', `≈ ${avg} хв на день — менше рекомендованого${tr.endsWith('↗') ? `, але ${tr}. Так тримати!` : tr ? `, і ${tr}.` : '.'}`, sub)
  }

  // theory of the week: test strategy (secrets & traps) and grammar / word formation; topics to go over in a lesson
  if (now) {
    const mark = (id: string) => input.marks.get(id)?.status ?? null
    const topics = theoryTopics().filter((t) => t.week === now.n)
    const frac = dayN / 7
    const part = (list: typeof topics, area: string, what: string) => {
      if (!list.length) return
      const done = list.filter((t) => mark(t.id))
      const left = list.filter((t) => !mark(t.id))
      const sub = done.length ? `опрацьовано: ${done.map((t) => t.title).join(' · ')}` : left.length ? `попереду: ${left.map((t) => t.title).join(' · ')}` : undefined
      ;(done.length >= list.length * frac * 0.8 ? G : W)(area, `${what} — опрацьовано ${done.length} з ${list.length} цього тижня.`, sub)
    }
    part(topics.filter((t) => t.kind === 'secret'), 'Стратегія тесту', 'секретики й пастки')
    part(topics.filter((t) => t.kind !== 'secret'), 'Граматика і словотвір', 'теми тижня')
    const hard = theoryTopics().filter((t) => t.week <= now.n && (mark(t.id) === 'review' || mark(t.id) === 'lost'))
    if (hard.length) W('Розібрати на занятті', hard.length === 1 ? 'одна тема ще не до кінця зрозуміла.' : `${hard.length} ${hard.length < 5 ? 'теми' : 'тем'} ще не до кінця зрозумілі.`, hard.map((t) => `${t.title} (${mark(t.id) === 'lost' ? '«не розумію»' : '«треба повторити»'})`).join(' · '))
  }

  const tooEarly = recent.length < 4 && !(extra && extra.logs.some((l) => l.day >= weekStart))
  return {
    good, work,
    emptyGood: tooEarly ? 'Тиждень тільки почався — успіхи з’являться після перших завдань.' : 'Поки нічого не виділяється.',
    emptyWork: 'Усе за планом.',
  }
}
