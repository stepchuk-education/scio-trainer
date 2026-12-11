import { statKey } from './items'
import { typeById } from './taskTypes'
import type { planStatus, ProgressInput } from './progress'
import { NORM, answerCap } from './norms'
import { cardMinutes } from './weekScore'

/* “Your week in short”: one line for every area of the work in the last 7 days —
   regularity, cards, own words, listening, reading, gap texts, grammar, word formation, GAP, mistakes, games.
   Each line lands in “going well” or “worth more attention”. The same facts for the student (as advice)
   and for the teacher (as a report). */

export interface SummaryExtra {
  logs: Array<{ day: string; action: string; created_at?: string }>
  games: Array<{ day: string; game?: string; duration_s?: number }>
  customCount: number
  /** word-workout progress marks: only their time counts */
  workout?: Array<{ item_id: string; day: string; time_ms: number }>
  /** the student prepares for GAP too */
  gap?: boolean
}
export type Who = 'student' | 'teacher'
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
  const T = (s: string, t: string) => (who === 'student' ? s : t)
  const weekAgo = minus(input.today, 6)
  // the word workout is reported with the words, not as a task type
  const recent = input.attempts.filter((a) => a.day >= weekAgo && !a.item_id.startsWith('ww:'))
  const good: Line[] = [], work: Line[] = []
  const G = (area: string, text: string) => good.push({ area, text })
  const W = (area: string, text: string) => work.push({ area, text })

  // regularity: which of the last 7 days had any activity
  if (extra) {
    const active = new Set<string>([...recent.map((a) => a.day), ...extra.logs.filter((l) => l.day >= weekAgo).map((l) => l.day), ...extra.games.filter((g) => g.day >= weekAgo).map((g) => g.day)])
    const days = Array.from({ length: 7 }, (_, k) => minus(input.today, 6 - k))
    const missed = days.filter((d) => d < input.today && !active.has(d)) // today is not over yet
    const n = days.filter((d) => active.has(d)).length
    const names = missed.map((d) => WD[new Date(d + 'T12:00:00').getDay()]).join(', ')
    if (missed.length === 0) G('Регулярність', T(`заходиш щодня (${n}/7) — саме так слова й закріплюються.`, `щодня без пропусків (${n}/7).`))
    else if (missed.length <= 2) G('Регулярність', T(`${n}/7 днів; пропущено: ${names}. Майже ідеально.`, `${n}/7 днів, пропущено: ${names}.`))
    else W('Регулярність', T(`${n}/7 днів, пропущено: ${names}. Краще 15 хвилин щодня, ніж година раз на тиждень.`, `лише ${n}/7 днів, пропущено: ${names}.`))
  }

  // words: cards and own words
  if (extra) {
    const wk = extra.logs.filter((l) => l.day >= weekAgo)
    const learned = wk.filter((l) => l.action === 'learned' || l.action === 'know').length
    const notYet = wk.filter((l) => l.action === 'not_yet' || l.action === 'review_fail').length
    const reviews = wk.filter((l) => l.action === 'review_ok' || l.action === 'review_fail').length
    const cm = Math.round([...new Set(wk.map((l) => l.day))].reduce((m, d) => m + cardMinutes(wk.filter((l) => l.day === d)), 0))
    const detail = `${wk.length} карток за ≈ ${cm} хв: нових вивчено ${learned}, «Not yet» ${notYet}, повторень ${reviews}`
    if (wk.length >= 25) G('Слова', `${detail}.`)
    else W('Слова', T(`${detail}. 5 нових на день — це ≈ 8 хвилин.`, `${detail} (норма ≈ 35 за тиждень).`))
    if (extra.customCount === 0) W('Свої слова', T('ще немає. Натисни на незнайоме слово в тексті чи поясненні — і воно потрапить у картки.', 'ще не додала жодного свого слова.'))
    else G('Свої слова', `${extra.customCount} у картках.`)
  }

  // each area of the test: how much and how well
  const byKey = new Map<string, { c: number; w: number; min: number }>()
  for (const a of recent) {
    if (a.skipped) continue
    const k = statKey(a.item_id); const r = byKey.get(k) ?? { c: 0, w: 0, min: 0 }
    if (a.correct) r.c++; else r.w++
    r.min += Math.min((a.time_ms || 60_000) / 60_000, answerCap(k)) // active time, one answer capped
    byKey.set(k, r)
  }
  for (const ar of AREAS) {
    if (ar.area === 'GAP' && extra && extra.gap === false) continue
    const keys = [...byKey.entries()].filter(([k]) => ar.match(k))
    const c = keys.reduce((n, [, r]) => n + r.c, 0), w = keys.reduce((n, [, r]) => n + r.w, 0)
    const mins = Math.round(keys.reduce((n, [, r]) => n + r.min, 0))
    const n = c + w
    if (n === 0) { W(ar.area, T(`цього тижня ще не було. ${ar.tip}.`, 'цього тижня не було жодного завдання.')); continue }
    const p = c / n
    // the weakest task type inside the area (for grammar: the topic)
    const weakest = keys.filter(([, r]) => r.c + r.w >= 3).map(([k, r]) => ({ k, p: r.c / (r.c + r.w) })).sort((x, y) => x.p - y.p)[0]
    const wName = weakest && weakest.p < 0.6 && keys.length > 1 ? `; найслабше — ${weakest.k.startsWith('grammar:') ? weakest.k.slice(8).replace(/-/g, ' ') : typeById(weakest.k)?.ua ?? weakest.k} (${pc(weakest.p)})` : ''
    const line = `${n} завдань за ≈ ${mins} хв, правильно ${pc(p)}${wName}.`
    if (n < 4) W(ar.area, T(`лише ${n} — замало, щоб побачити рівень. ${ar.tip}.`, `лише ${n} завдань — замало для висновків.`))
    else if (p >= 0.7) G(ar.area, line)
    else W(ar.area, T(`${line} Перечитай пояснення до помилок — вони в Library → Growth points.`, `${line} Варто розібрати на уроці.`))
  }

  // mistakes: how many and which kind
  const wrong = recent.filter((a) => !a.correct && !a.skipped)
  if (recent.length) {
    const top = [...wrong.reduce((m, a) => { const k = statKey(a.item_id); return m.set(k, (m.get(k) ?? 0) + 1) }, new Map<string, number>())]
      .sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k.startsWith('grammar:') ? 'граматика' : typeById(k)?.ua.replace(/\s\d.*$/, '') ?? k} ${n}`)
    const share = wrong.length / recent.length
    if (wrong.length === 0) G('Помилки', 'жодної цього тижня.')
    else if (share <= 0.3) G('Помилки', `${wrong.length} з ${recent.length} відповідей (${pc(share)}); найбільше: ${top.join(', ')}.`)
    else W('Помилки', T(`${wrong.length} з ${recent.length} відповідей (${pc(share)}); найбільше: ${top.join(', ')}. Повтори їх у Growth points.`, `${wrong.length} з ${recent.length} відповідей (${pc(share)}); найбільше: ${top.join(', ')}.`))
  }

  // games: they fix words and rules in memory
  if (extra) {
    const wk = extra.games.filter((g) => g.day >= weekAgo)
    const gameDays = new Set(wk.map((g) => g.day)).size
    const since = daysSinceGame(extra.games, input.today)
    const kinds = new Set(wk.map((g) => g.game)).size
    const gm = Math.round(wk.reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0))
    const rec = NORM.gamesDaily * 7
    if (wk.length === 0) W('Ігри', T(`цього тижня ще не було. Рекомендуємо ${NORM.gamesDaily} хв на день — ігри закріплюють слова й правила.`, since === Infinity ? 'жодної гри ще не було.' : `не грала ${since} дн.`))
    else if (since >= 3) W('Ігри', T(`${wk.length} за тиждень (≈ ${gm} хв із рекомендованих ${rec}), але останні ${since} дні без ігор.`, `${wk.length} за тиждень, ≈ ${gm} хв із ${rec}; уже ${since} дн. без ігор.`))
    else if (gm < rec * 0.5) W('Ігри', T(`${wk.length} за тиждень, ≈ ${gm} хв — замало: рекомендуємо ${NORM.gamesDaily} хв на день (${rec} за тиждень).`, `${wk.length} за тиждень, ≈ ${gm} хв із рекомендованих ${rec} — замало.`))
    else G('Ігри', `${wk.length} за тиждень у ${gameDays} ${gameDays === 1 ? 'день' : 'дні'}, ≈ ${gm} хв${kinds > 1 ? `, ${kinds} різні ігри` : ''}.`)
  }

  // time on theory (measured since SQL 007): is there enough of it to understand a topic?
  const opened = [...input.marks.values()].filter((m) => m.last_seen && m.last_seen.slice(0, 10) >= weekAgo && (m.seconds ?? 0) > 0)
  if (opened.length) {
    const avg = Math.round(opened.reduce((t, m) => t + (m.seconds ?? 0), 0) / opened.length / 60)
    if (avg >= 8) G('Теорія', `${opened.length} ${opened.length === 1 ? 'тема' : 'теми'}, в середньому ≈ ${avg} хв на тему.`)
    else W('Теорія', T(`${opened.length} ${opened.length === 1 ? 'тема' : 'теми'}, але в середньому ≈ ${avg} хв на тему — замало, щоб розібратися. Рекомендуємо ≈ ${NORM.theory} хв: приклади, своє речення, нові слова в словник.`, `${opened.length} тем, ≈ ${avg} хв на тему — проглядає побіжно (норма ≈ ${NORM.theory}).`))
  }

  // theory of the current week
  const theoryLeft = plan.rows.find((r) => r.expected > 0 && r.expected < 1)?.items.find((i) => i.key.endsWith('-theory'))
  if (theoryLeft && theoryLeft.done < theoryLeft.target) W('Теорія тижня', T(`${theoryLeft.done}/${theoryLeft.target} з позначкою «Got it». Почни з неї — так вправи підуть легше.`, `${theoryLeft.done}/${theoryLeft.target} позначено «Got it».`))

  const tooEarly = recent.length < 4 && !(extra && extra.logs.some((l) => l.day >= weekAgo))
  const emptyGood = tooEarly
    ? T('Цього тижня ще мало зроблено, тож сильні сторони поки не видно. Кілька завдань — і тут з’являться перші успіхи.', 'Цього тижня ще замало відповідей, щоб побачити сильні сторони.')
    : T('Поки нічого не виділяється — це нормально на початку тижня.', 'Поки нічого не виділяється.')
  return { good, work, emptyGood, emptyWork: T('Усе рівно — так тримати.', 'Усе за планом.') }
}
