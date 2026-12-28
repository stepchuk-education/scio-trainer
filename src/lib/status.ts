import { weekScore, type WeekScore } from './weekScore'
import { planStatus, type ProgressInput } from './progress'

/* One status for a student, the same in the teacher's list, on the student's page and on the student's Today.
   Compared with the plan at the END OF YESTERDAY until she has practised today (a morning before practice is never
   “behind”); once she has practised today, with the plan for TODAY — the marker she sees on the bar.
     ok      — Все добре: practises regularly, close to the plan
     slight  — Трохи відстає (grey text): 15–30 points behind, or 2 days without practice, or 1–2 unfinished items from past weeks
     help    — Потрібна увага (orange): more than 30 points behind, or 3+ days without practice, or 3+ unfinished items
     new     — Ще не почав (grey): no activity yet
     pause   — Пауза (grey): 7+ days without practice */

export type StatusKey = 'ok' | 'slight' | 'help' | 'new' | 'pause'
export interface Status { key: StatusKey; ua: string; en: string; reason?: string }

const DAY = 86_400_000

export function studentStatus(o: { ws: WeekScore | null; lastActive: string | null; today: string; missed: number }): Status {
  const { ws, lastActive, today, missed } = o
  if (!lastActive) return { key: 'new', ua: 'Ще не почав(ла)', en: 'Not started yet' }
  const idle = Math.max(0, Math.round((Date.parse(today) - Date.parse(lastActive.slice(0, 10))) / DAY))
  if (idle >= 7) return { key: 'pause', ua: `Пауза · ${idle} дн. без занять`, en: `Paused · ${idle} days` }
  // behind = what she did (material, time, days) against the plan; quality is not part of it — a week done in full is on track
  const e = ws?.effort
  const behind = !ws ? 0 : e ? Math.max(0, (idle === 0 ? e.expected : e.expectedYesterday) - e.got) : Math.max(0, (idle === 0 ? ws.expected : ws.expectedYesterday) - ws.total)
  if (behind > 30) return { key: 'help', ua: 'Сильно відстає — треба надолужити', en: 'Far behind' }
  if (idle >= 3) return { key: 'help', ua: `Не займається ${idle} дні`, en: `${idle} days without practice` }
  if (missed >= 3) return { key: 'help', ua: 'Багато незавершеного з минулих тижнів', en: 'A lot left from past weeks', reason: `${missed} пунктів` }
  if (behind >= 15) return { key: 'slight', ua: 'Трохи відстає', en: 'A bit behind' }
  if (idle === 2) return { key: 'slight', ua: '2 дні без занять', en: '2 days without practice' }
  if (missed > 0) return { key: 'slight', ua: 'Є незавершене з минулих тижнів', en: 'Something left from past weeks', reason: `${missed}` }
  return { key: 'ok', ua: 'За планом ✓', en: 'On track ✓' }
}

/** How a status looks: dot colour and the label style (only “help” and “ok” get a filled pill). */
export const STATUS_DOT: Record<StatusKey, string> = { ok: 'bg-matcha', slight: 'bg-grey-300', help: 'bg-orange', new: 'bg-grey-300', pause: 'bg-grey-300' }
export const STATUS_LABEL: Record<StatusKey, string> = {
  ok: 'rounded-full bg-matcha px-3 py-1 text-xs font-black text-ink',
  help: 'rounded-full bg-orange px-3 py-1 text-xs font-black text-ink',
  slight: 'rounded-full border-2 border-orange px-3 py-0.5 text-xs font-black', new: 'text-xs font-bold text-muted', pause: 'text-xs font-bold text-muted',
}

/** The student's status from her own data (the path card and the to-do use the same one). */
export function statusOf(input: ProgressInput, extra: { logs: Array<{ day: string }>; games: Array<{ day: string }>; workout: Array<{ day: string }> }): Status {
  const plan = planStatus(input)
  const nowRow = plan.rows.find((r) => r.expected > 0 && r.expected < 1)
  const missed = plan.missed.filter((i) => !nowRow || i.week !== nowRow.w.n)
  const ws = weekScore(input, extra.logs as never, extra.games as never, extra.workout as never)
  const lastActive = [...input.attempts, ...extra.logs, ...extra.games, ...extra.workout].map((x) => x.day).sort().pop() ?? null
  return studentStatus({ ws, lastActive, today: input.today, missed: missed.length })
}
