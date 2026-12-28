import { mathsOn } from '../../lib/mathWords'
import { addDays, daysBetween } from '../../lib/dates'
import { readInfo } from '../../lib/info'
import { missedMocks } from '../../lib/mock'
import { perDayOf } from '../../lib/dailyWords'
import { everLearned, planOf, wordsOf, workoutWords } from '../../lib/wordPlan'
import { currentWeek, weekSoFar } from '../../lib/program'
import { planStatus } from '../../lib/progress'
import { streakOf, newWordsOn, wordStats } from '../../lib/stats'
import { latestByItem, growthPoints } from '../../lib/practice'
import { statKey, reviewMcq, reviewWf } from '../../lib/items'
import { typeById } from '../../lib/taskTypes'
import { GRAMMAR } from '../../content/grammar'
import { readNotes } from '../../lib/notes'
import { openWeeks, isWeekOpen } from '../../lib/access'
import { theorySummary } from '../../lib/theory'
import { WW_PROGRESS, weekScore } from '../../lib/weekScore'
import { studentStatus } from '../../lib/status'
import type { StudentData } from './useStudentData'
import { pullUp } from '../../lib/pullUp'
import { withDict } from '../../lib/dictionary'

/* One look at a student: where she is in the program and what she needs help with.
   Used on the teacher's home (one card per student) and at the top of the student page. */

/** go: where a click on the flag leads on the student page */
export interface WorkoutState { state: 'none' | 'started' | 'done'; step: number; steps: number; at: string | null; minutes: number; notLearned: string[] }

export type FlagGo = 'mistakes' | 'theory' | 'notes' | 'plan' | 'activity' | 'missed' | 'pullup'
/** id: which inline detail a click opens (the teacher sees it in place, without leaving the card) */
export interface Flag { id: string; text: string; tone: 'alert' | 'warn' | 'ok'; go?: FlagGo }

export const typeLabel = (key: string) => {
  if (key.startsWith('grammar:')) return GRAMMAR.find((x) => x.id === key.slice(8))?.title ?? key
  return typeById(key)?.ua ?? key
}

export function snapshot(data: StudentData, today: string) {
  const week = currentWeek(today, data.settings.attempt2)
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  const packs = planOf(data.settings).packs
  const pin = {
    today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, packs: planOf(data.settings).packs, maths: mathsOn(data.settings), perDay: perDayOf(data.settings), attempts: data.attempts,
    progress: map, marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results,
  }
  const plan = planStatus(pin)
  const nowRow = plan.rows.find((r) => r.expected > 0 && r.expected < 1) ?? plan.rows.find((r) => r.w.n === week?.n)
  const days = [...data.logs, ...data.games, ...data.attempts, ...data.workout].map((x) => x.day)
  const last = [...data.logs.map((l) => l.created_at), ...data.games.map((g) => g.created_at), ...data.attempts.map((a) => a.created_at), ...data.workout.map((a) => a.created_at)].sort().pop() ?? null
  const lastDay = days.length ? days.reduce((a, b) => (a > b ? a : b)) : null
  const idle = lastDay ? daysBetween(lastDay, today) : null
  const streak = streakOf(data.logs, data.games, today, [...data.attempts, ...data.workout])
  // active days of the current programme week (day N of 7), not of the last 7 days
  const wk = weekSoFar(today, data.settings.attempt2)
  const activeDays = wk.days.filter((d) => days.includes(d)).length
  const dayN = wk.dayN
  const words = wordStats(wordsOf(packs, data.custom), map, today)
  const newToday = newWordsOn(data.logs, today)

  // mistakes of the current week that she has not fixed later
  const latest = latestByItem(data.attempts)
  const inWeek = week ? data.attempts.filter((a) => a.day >= week.start && a.day <= week.end) : []
  const open = new Map<string, typeof inWeek[number]>()
  for (const a of inWeek) if (!a.correct && !latest.get(a.item_id)?.correct) open.set(a.item_id, a)
  const openMistakes = [...open.values()]
  // Growth points: exactly the student's list in Library → Growth points (latest answer wrong or skipped)
  const growth = growthPoints<{ id: string; week: number }>([...reviewWf(), ...reviewMcq()], data.attempts)
  const growthWeek = growth.filter((g) => open.has(g.id)).length
  const growthBy = [...growth.reduce((m, g) => { const k = statKey(g.id); return m.set(k, (m.get(k) ?? 0) + 1) }, new Map<string, number>()).entries()]
    .sort((a, b) => b[1] - a[1]).map(([k, n]) => ({ key: k, label: typeLabel(k), n }))

  // weakest task type this week (at least 4 answers, accuracy under 50%)
  const byType = new Map<string, { c: number; w: number }>()
  for (const a of inWeek) { if (a.skipped) continue; const k = statKey(a.item_id); const r = byType.get(k) ?? { c: 0, w: 0 }; if (a.correct) r.c++; else r.w++; byType.set(k, r) }
  const weak = [...byType.entries()].filter(([, r]) => r.c + r.w >= 4 && r.c / (r.c + r.w) < 0.5)
    .sort((a, b) => a[1].c / (a[1].c + a[1].w) - b[1].c / (b[1].c + b[1].w)).map(([k, r]) => ({ key: k, label: typeLabel(k), acc: r.c / (r.c + r.w) }))

  const access = openWeeks(today, data.settings.attempt2, data.weeks)
  const theory = theorySummary(data.marks, (w) => isWeekOpen(w, access))
  const notes = readNotes(data.settings)
  const openNotes = notes.filter((n) => !n.d)
  const flagged = openNotes.filter((n) => n.p)
  const mocks = [...data.results].sort((a, b) => b.date.localeCompare(a.date))

  // unfinished items of weeks that are over (not the current one)
  const missed = [...plan.missed.filter((i) => i.week !== week?.n), ...(week ? missedMocks(week.n, data.results, data.attempts, readInfo(data.settings)?.tests ?? 'both') : [])]
  // for the word rows: exactly which words are still open, so the teacher sees what to work on
  const passedWw = new Set(data.attempts.filter((a) => a.item_id.startsWith('ww:') && a.correct).map((a) => a.item_id.slice(3)))
  // word workout (“all words”, the last day of the week): not started / paused at step N / finished
  const workoutOf = (to: string): WorkoutState => {
    const pk = Number(/pack=(\d+)/.exec(to)?.[1])
    const marks = data.workout.filter((m) => m.item_id === `${WW_PROGRESS}${pk}:all`).sort((a, b) => a.created_at.localeCompare(b.created_at))
    const pack = packs.find((p) => p.pack === pk)
    const tried = new Set(data.attempts.filter((a) => a.item_id.startsWith('ww:')).map((a) => a.item_id.slice(3)))
    const words = pack ? workoutWords(pack, map) : []
    const last = marks[marks.length - 1]
    const [at, total] = (last?.answer ?? '0/0').split('/').map(Number)
    const finished = (!!last && at >= total && total > 0) || (words.length > 0 && words.every((w) => tried.has(w.id)))
    const minutes = Math.round(marks.reduce((m, x) => m + Math.min((x.time_ms || 0) / 60_000, 20), 0))
    return {
      state: finished ? 'done' : last ? 'started' : 'none', step: at, steps: total, at: last?.created_at ?? null, minutes,
      notLearned: finished ? words.filter((w) => !passedWw.has(w.id)).map((w) => w.en) : [],
    }
  }
  const missedWords: Record<string, string[]> = {}
  for (const i of missed) {
    const pk = Number(/pack=(\d+)/.exec(i.to)?.[1])
    const pack = packs.find((p) => p.pack === pk)
    if (!pack) continue
    if (i.key.endsWith('-workout')) continue
    // v2 packs are pools: only the words she met and has not learned yet
    const open = pack.words.filter((w) => (pack.goal ? map.get(w.id)?.status === 'not_yet' && !everLearned(map.get(w.id)) : !everLearned(map.get(w.id))))
    missedWords[i.key] = open.map((w) => w.en)
  }
  // “Підтягнути”: worked through, not mastered yet (not-yet words, failed workout words, theory ↻ / ?)
  const pull = pullUp({ words: withDict(wordsOf(packs, data.custom), map), packs, progress: map, attempts: data.attempts, marks: new Map(data.marks.map((m) => [m.topic, m])), weekN: week?.n ?? 99 })
  const pullWords = [...pull.words, ...pull.workout.flatMap((x) => x.words)].filter((w, i, a) => a.findIndex((z) => z.id === w.id) === i)
  const flags: Flag[] = []
  if (idle == null) flags.push({ id: 'idle', text: 'Ще не займалася', tone: 'alert', go: 'activity' })
  else if (idle >= 2) flags.push({ id: 'idle', text: `Не займалася ${idle} дн.`, tone: 'alert', go: 'activity' })
  // the one status (the same words the student sees on her bar); the task count is only a detail for the teacher
  const status = studentStatus({ ws: weekScore(pin, data.logs, data.games, data.workout), lastActive: last, today, missed: missed.length })
  // (the “unfinished from past weeks” status has its own pill below — no second one)
  if ((status.key === 'help' || status.key === 'slight') && !/незаверш/.test(status.ua)) flags.push({ id: 'behind', text: `${status.ua}${status.reason ? ` · ${status.reason}` : ''}`, tone: status.key === 'help' ? 'alert' : 'warn', go: 'plan' })
  if (missed.length) flags.push({ id: 'missed', text: `${missed.length} незавершених з минулих тижнів`, tone: 'warn', go: 'missed' })
  if (flagged.length) flags.push({ id: 'notes', text: `🚩 ${flagged.length} ${flagged.length === 1 ? 'важливе питання' : 'важливих питань'} у нотатках`, tone: 'alert', go: 'notes' })
  if (theory.lost.length) flags.push({ id: 'lost', text: `Не розуміє теорію: ${theory.lost.map((t) => t.title).join(', ')}`, tone: 'alert', go: 'theory' })
  if (theory.review.length) flags.push({ id: 'review', text: `Повторити теорію: ${theory.review.length}`, tone: 'warn', go: 'theory' })
  for (const w of weak.slice(0, 2)) flags.push({ id: `weak:${w.key}`, text: `Слабко: ${w.label} · ${Math.round(w.acc * 100)}%`, tone: 'warn', go: 'mistakes' })
  if (pullWords.length >= 5) flags.push({ id: 'pullup', text: `Підтягнути слова · ${pullWords.length}`, tone: 'warn', go: 'pullup' })
  if (growth.length >= 5) flags.push({ id: 'growth', text: `Підтягнути · помилки ${growth.length}${growthWeek ? ` (${growthWeek} цього тижня)` : ''}`, tone: 'warn', go: 'mistakes' })
  if (!flags.length) flags.push({ id: 'ok', text: status.ua, tone: 'ok' })

  return {
    today, workoutOf, week, plan, status, nowRow, missed, missedWords, last, idle, streak, activeDays, dayN, words, newToday, wordsGoalMet: newToday >= perDayOf(data.settings),
    openMistakes, growth, growthWeek, growthBy, weak, theory, notes, pull, pullWords, openNotes, flagged, mocks, flags,
    needsHelp: flags.some((f) => f.tone === 'alert'),
  }
}

export type Snapshot = ReturnType<typeof snapshot>
