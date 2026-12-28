import { planStatus, type ProgressInput } from './progress'
import { statKey } from './items'
import { NORM, WEEK_DAYS, WEEK_MINUTES, answerCap } from './norms'
import { currentWeek, getWeeks, type Week } from './program'
import { daysBetween } from './dates'
import { timeSplit } from './timeSplit'
import { theoryTopics } from './theory'
import { everLearned } from './stats'

/* Week score, 0–100: how this week is going, in one number.
     Material    40 — the week's plan, every task weighted by its recommended time
                      (a listening recording weighs like 25 word-formation sentences, not like one);
     Quality     25 — right on the first try + words still remembered at review (85% and more = full);
     Practice    20 — real active time against the recommended ≈ 420 min a week (about an hour a day)
                      (one answer counts at most a few minutes, gaps over 2 min between cards do not count);
     Regularity  15 — days with practice, 5 of 7 = full.
   The test readiness (whole course) stays a separate, smaller number. */

export interface ScoreLog { day: string; action: string; created_at?: string }
export interface ScoreGame { day: string; duration_s?: number }
export interface WeekScore {
  week: Week | null
  total: number
  /** points the plan expects by today (the week goes 0 → 100 from Monday to Sunday) */
  expected: number
  /** …and by the end of yesterday: a morning without practice yet is not “behind” */
  expectedYesterday: number
  /** the same without quality: what she DID (material, time, days) and what the plan expects of it — the status compares these,
      so a week done in full is never “behind” because of mistakes (mistakes show in «Успішність» and «Підтягнути») */
  effort?: { got: number; expected: number; expectedYesterday: number; materialDone: boolean }
  /** first-try accuracy of this week's answers (n = how many items) — for the “варто підтягнути” note */
  accuracy?: { acc: number; n: number }
  parts: Array<{ key: 'material' | 'quality' | 'time' | 'days'; en: string; ua: string; points: number; max: number; detail: string }>
  minutes: { tasks: number; cards: number; games: number; theory: number; total: number }
}

/** Minutes of recommended work behind one unit of a plan item. */
function unitMinutes(key: string): number {
  const k = key.replace(/^\d+-/, '')
  if (k === 'theory') return NORM.theory
  if (k === 'words') return (NORM.wordsDaily * 7) / 35 // a pack of 35 words (5 a day) over a week of daily sessions
  if (k === 'workout') return NORM.workoutWord
  if (k === 'wf') return NORM.wfSentence
  if (k.startsWith('gr-')) return NORM.grammarEx
  if (k === 'listening') return NORM.listening
  if (k === 'reading') return NORM.reading
  if (k === 'gaptexts') return NORM.gapText
  if (k.startsWith('pdf-')) return 35
  if (k.startsWith('gap-')) return NORM.gapTask
  return 1
}

/** Workout progress marks (where she paused): not answers — they only carry the time spent. */
export const WW_PROGRESS = 'ww:~p:'
export const isWorkoutProgress = (id: string) => id.startsWith(WW_PROGRESS)

/** Active practice minutes between two days (inclusive), by kind — the same rules for the week score and for each day. */
export function practiceMinutes(
  attempts: Array<{ item_id: string; day: string; time_ms: number; skipped?: boolean }>, logs: ScoreLog[], games: ScoreGame[],
  marks: Array<{ topic?: string; last_seen?: string | null; seconds?: number | null }>, from: string, to: string,
) {
  // one way of counting time everywhere (the teacher's quick card, the week score, Activity): lib/timeSplit
  const t = timeSplit({
    attempts: attempts.filter((a) => !isWorkoutProgress(a.item_id)) as never,
    workout: attempts.filter((a) => isWorkoutProgress(a.item_id)) as never,
    logs, games: games as never, marks,
  }, from, to)
  const tasks = t.long.min + t.short.min + t.rest.min
  return { tasks, cards: t.words.min, games: t.games.min, theory: t.theory.min, total: t.total }
}

/** Card time: the gaps between swipes in one sitting (≤ 2 min each), plus a few seconds for the first card. */
export function cardMinutes(logs: ScoreLog[]): number {
  const ts = logs.map((l) => (l.created_at ? Date.parse(l.created_at) : NaN)).filter((x) => !Number.isNaN(x)).sort((a, b) => a - b)
  if (!ts.length) return logs.length * 0.25
  let ms = 15_000
  for (let i = 1; i < ts.length; i++) { const gap = ts[i] - ts[i - 1]; ms += gap <= 120_000 ? gap : 15_000 }
  return ms / 60_000
}

export function weekScore(inp: ProgressInput, logs: ScoreLog[], games: ScoreGame[], workout: Array<{ item_id: string; day: string; time_ms: number }> = []): WeekScore {
  const week = currentWeek(inp.today, inp.attempt2) ?? getWeeks(inp.attempt2).find((w) => w.start > inp.today) ?? null
  const empty: WeekScore = { week, total: 0, expected: 0, expectedYesterday: 0, parts: [], minutes: { tasks: 0, cards: 0, games: 0, theory: 0, total: 0 } }
  if (!week) return empty
  const from = week.start, to = inp.today < week.end ? inp.today : week.end
  const inWeek = (d: string) => d >= from && d <= to
  const passed = inp.today < week.start ? 0 : Math.min(1, (daysBetween(week.start, to) + 1) / (daysBetween(week.start, week.end) + 1))

  // 1. material: the plan of this week, weighted by time
  const row = planStatus(inp).rows.find((r) => r.w.n === week.n)
  let need = 0, got = 0
  for (const it of row?.items ?? []) { const m = unitMinutes(it.key); need += it.target * m; got += it.done * m }
  const material = need ? got / need : 0

  // 2. quality: first try on each item answered this week + words remembered at review
  const wkAttempts = inp.attempts.filter((a) => inWeek(a.day) && !a.skipped && !isWorkoutProgress(a.item_id) && !a.item_id.startsWith('pdf:'))
  const first = new Map<string, boolean>()
  for (const a of [...wkAttempts].sort((x, y) => (x.created_at ?? '').localeCompare(y.created_at ?? ''))) if (!first.has(a.item_id)) first.set(a.item_id, a.correct)
  const n = first.size
  const acc = n ? [...first.values()].filter(Boolean).length / n : 0
  const wkLogs = logs.filter((l) => inWeek(l.day))
  const rev = wkLogs.filter((l) => l.action === 'review_ok' || l.action === 'review_fail')
  const ret = rev.length ? rev.filter((l) => l.action === 'review_ok').length / rev.length : acc
  // mastery (soft): of what she worked through this week, how much became hers —
  // the week's words learned (vs “not yet”) and the week's theory marked ✓ (vs ↻ / ?). At most a few points.
  const wpack = (inp.packs ?? []).find((p) => p.pack === week.homework.pack)
  const met = (wpack?.words ?? []).map((w) => inp.progress.get(w.id)).filter((p) => p && p.status !== 'new' && p.status !== 'known')
  const learnedW = met.filter((p) => everLearned(p)).length
  const marked = theoryTopics().filter((t) => t.week === week.n).map((t) => inp.marks.get(t.id)?.status).filter(Boolean)
  const gotT = marked.filter((x) => x === 'got').length
  const mastery = met.length + marked.length ? (learnedW + gotT) / (met.length + marked.length) : acc
  const raw = n || rev.length ? 0.6 * acc + 0.2 * ret + 0.2 * mastery : 0
  const scaled = Math.max(0, Math.min(1, (raw - 0.4) / 0.45)) // 40% → 0, 85% and more → full
  const evidence = Math.min(1, (n + rev.length) / 15) // a handful of answers is not enough to judge
  const quality = scaled * evidence

  // 3. practice time (active, capped)
  const pm = practiceMinutes([...inp.attempts, ...workout], logs, games, [...inp.marks.values()], from, to)
  const { tasks, cards, games: gameMin, theory } = pm
  const minutes = pm.total
  const time = Math.min(1, minutes / WEEK_MINUTES)

  // 4. regularity
  const days = new Set([...[...inp.attempts, ...workout].filter((a) => inWeek(a.day)).map((a) => a.day), ...wkLogs.map((l) => l.day), ...games.filter((g) => inWeek(g.day)).map((g) => g.day)]).size
  const regular = Math.min(1, days / WEEK_DAYS)

  const pts = (x: number, max: number) => Math.round(x * max)
  const parts: WeekScore['parts'] = [
    { key: 'material', en: 'Material', ua: 'Матеріал тижня', points: pts(material, 40), max: 40, detail: `${row?.done ?? 0}/${row?.target ?? 0} завдань плану; важать за часом` },
    { key: 'quality', en: 'Quality', ua: 'Якість', points: pts(quality, 25), max: 25, detail: n || rev.length ? `з першої спроби ${Math.round(acc * 100)}%${rev.length ? ` · слова на повторенні ${Math.round(ret * 100)}%` : ''}${met.length + marked.length ? ` · засвоєно ${Math.round(mastery * 100)}%` : ''}` : 'ще немає відповідей цього тижня' },
    { key: 'time', en: 'Practice time', ua: 'Час практики', points: pts(time, 20), max: 20, detail: `${Math.round(minutes)} з ${WEEK_MINUTES} хв (завдання ${Math.round(tasks)} · картки ${Math.round(cards)} · ігри ${Math.round(gameMin)} · теорія ${Math.round(theory)})` },
    { key: 'days', en: 'Regularity', ua: 'Регулярність', points: pts(regular, 15), max: 15, detail: `${days} ${days === 1 ? 'день' : days < 5 ? 'дні' : 'днів'} із заняттями (повний бал — ${WEEK_DAYS})` },
  ]
  const total = parts.reduce((s, p) => s + p.points, 0)
  // by today the plan expects: material, time and days in proportion to the week passed, quality at a good level
  const exp = (f: number) => Math.round(f * (40 + 20 + 15) + 25 * 0.8 * Math.min(1, f * 2))
  const expected = exp(passed)
  const daysInWeek = daysBetween(week.start, week.end) + 1
  const passedY = inp.today <= week.start ? 0 : Math.min(1, daysBetween(week.start, inp.today) / daysInWeek)
  const q = parts.find((p) => p.key === 'quality')!.points
  const effort = { got: total - q, expected: Math.round(passed * 75), expectedYesterday: Math.round(passedY * 75), materialDone: need > 0 && got >= need }
  return { week, total, expected, expectedYesterday: exp(passedY), effort, accuracy: { acc, n }, parts, minutes: { tasks, cards, games: gameMin, theory, total: minutes } }
}
