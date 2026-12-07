import { statKey } from './items'
import { typeById } from './taskTypes'
import type { planStatus, ProgressInput } from './progress'

/* “Your week in short”: what goes well and what needs more attention, from the last 7 days.
   The same facts for the student (as advice) and for the teacher (as a report). */

export interface SummaryExtra { logs: Array<{ day: string; action: string }>; games: Array<{ day: string }>; customCount: number }
export type Who = 'student' | 'teacher'

export function weekSummary(input: ProgressInput, extra: SummaryExtra | undefined, plan: ReturnType<typeof planStatus>, who: Who) {
  const T = (s: string, t: string) => (who === 'student' ? s : t)
  const weekAgo = new Date(Date.parse(input.today) - 6 * 86_400_000).toISOString().slice(0, 10)
  const recent = input.attempts.filter((a) => a.day >= weekAgo)
  const by = new Map<string, { c: number; w: number }>()
  for (const a of recent) { if (a.skipped) continue; const k = statKey(a.item_id); const r = by.get(k) ?? { c: 0, w: 0 }; if (a.correct) r.c++; else r.w++; by.set(k, r) }
  const acc = [...by.entries()].filter(([, r]) => r.c + r.w >= 4).map(([k, r]) => ({ k, p: r.c / (r.c + r.w) })).sort((x, y) => y.p - x.p)
  const name = (k: string) => (k.startsWith('grammar:') ? 'граматика' : typeById(k)?.ua ?? k)
  const good: string[] = [], work: string[] = []
  const best = acc[0], worst = acc[acc.length - 1]
  if (best && best.p >= 0.7) good.push(`Найкраще вдається: ${name(best.k)} (${Math.round(best.p * 100)}%).`)
  if (worst && worst !== best && worst.p < 0.5) work.push(T(`Найслабше поки: ${name(worst.k)} (${Math.round(worst.p * 100)}%). Повтори їх у блоці «Робота над помилками» на Сьогодні.`, `Найслабше: ${name(worst.k)} (${Math.round(worst.p * 100)}%) — варто розібрати на уроці.`))
  if (extra) {
    const cards = extra.logs.filter((l) => l.day >= weekAgo).length
    if (cards >= 25) good.push(`Слова йдуть добре: ${cards} карток за тиждень.`)
    else work.push(T(`Словам поки мало уваги: ${cards} карток за тиждень. 5 нових на день — це ≈ 8 хвилин.`, `Мало слів: ${cards} карток за тиждень (норма ≈ 35).`))
    if (extra.customCount === 0) work.push(T('Своїх слів ще немає. Натисни на незнайоме слово в тексті чи поясненні — і воно потрапить у твої картки.', 'Ще не додала жодного свого слова.'))
    if (!extra.games.some((g) => g.day >= weekAgo)) work.push(T('Цього тижня ще не було ігор. Ігри — швидкий спосіб закріпити слова.', 'Цього тижня не грала в ігри.'))
  }
  const grammarDone = recent.filter((a) => statKey(a.item_id).startsWith('grammar:')).length
  if (grammarDone >= 8) good.push(T(`Граматика: ${grammarDone} вправ за тиждень — супер.`, `Граматика: ${grammarDone} вправ за тиждень.`))
  if (recent.length >= 30) good.push(T(`Ти зробила ${recent.length} завдань за тиждень — гарний темп.`, `${recent.length} завдань за тиждень — гарний темп.`))
  const theoryLeft = plan.rows.find((r) => r.expected > 0 && r.expected < 1)?.items.find((i) => i.key.endsWith('-theory'))
  if (theoryLeft && theoryLeft.done < theoryLeft.target) work.push(T(`Теорія тижня: ${theoryLeft.done}/${theoryLeft.target} з позначкою «Зрозуміло». Почни з неї — так вправи підуть легше.`, `Теорія тижня: ${theoryLeft.done}/${theoryLeft.target} позначено «Зрозуміло».`))
  const tooEarly = recent.length < 4 && !(extra && extra.logs.some((l) => l.day >= weekAgo))
  const emptyGood = tooEarly
    ? T('Цього тижня ще мало зроблено, тож сильні сторони поки не видно. Кілька завдань — і тут з’являться перші успіхи.', 'Цього тижня ще замало відповідей, щоб побачити сильні сторони.')
    : T('Поки нічого не виділяється — це нормально на початку тижня.', 'Поки нічого не виділяється.')
  return { good, work, emptyGood, emptyWork: T('Усе рівно — так тримати.', 'Усе за планом.') }
}
