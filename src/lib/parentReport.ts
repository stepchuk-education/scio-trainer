import { planStatus, type ProgressInput } from './progress'
import { preparation } from './readiness'
import { weekSummary, type SummaryExtra } from './summary'
import { theoryTopics, secretsTotal } from './theory'
import { SEALED_SETS, setUsed } from './mock'
import { NORM } from './norms'
import { timeSplit } from './timeSplit'
import { addDays } from './dates'

/* What the parents' report (public/report.html) shows from the platform, worked out here so it is the same
   as what the student sees: the plan status (the one on her path), readiness and its parts, this week's words,
   grammar and secrets, the hard topics, and the in-app mock tests of the programme. Saved by reportSnapshot. */
export function parentSnapshot(inp: ProgressInput, extra: SummaryExtra, tests: 'en' | 'gap' | 'both' = 'both') {
  const plan = planStatus(inp)
  const prep = preparation(inp)
  const row = plan.rows.find((r) => inp.today >= r.w.start && inp.today <= r.w.end)
  const item = (k: string) => row?.items.find((i) => i.key === `${row.w.n}-${k}`)
  const mark = (id: string) => inp.marks.get(id)?.status ?? null
  const now = row ? theoryTopics().filter((t) => t.week === row.w.n) : []
  const words = item('words')
  const sum = weekSummary(inp, extra, plan, 'parent')
  // “Your week in short” exactly as the student sees it on her Today: the parents see the same
  const student = weekSummary(inp, extra, plan, 'student')
  // her active minutes day by day, counted exactly as on the platform (the report shows these, not its own estimate)
  const tdata = { attempts: inp.attempts, workout: (extra.workout ?? []) as never, logs: extra.logs as never, games: extra.games as never, marks: [...inp.marks.values()] }
  const daily: Record<string, number> = {}
  for (let d = addDays(inp.today, -70); d <= inp.today; d = addDays(d, 1)) { const m = Math.round(timeSplit(tdata, d, d).total); if (m > 0) daily[d] = m }
  return {
    daily_minutes: daily,
    week: row ? { n: row.w.n, start: row.w.start, end: row.w.end } : null,
    status: { status: plan.status, behindBy: plan.behindBy },
    parts: prep.parts.map((p) => ({ key: p.key, ua: p.ua, weight: p.weight, ratio: Math.round(Math.min(1, p.ratio) * 100) / 100, detail: p.detail })),
    words: words ? { done: words.done, target: words.target } : null,
    grammar: now.filter((t) => t.kind !== 'secret').map((t) => ({ ua: t.ua, status: mark(t.id) })),
    secrets: now.filter((t) => t.kind === 'secret').map((t) => ({ ua: t.ua, status: mark(t.id) })),
    secretsCourse: secretsTotal(inp.marks),
    // grammar and word formation over the whole course: topics worked through (any mark) of all
    grammarCourse: (() => { const all = theoryTopics().filter((t) => t.kind !== 'secret'); return { done: all.filter((t) => !!mark(t.id)).length, total: all.length } })(),
    hard: row ? theoryTopics().filter((t) => t.week <= row.w.n && (mark(t.id) === 'review' || mark(t.id) === 'lost')).map((t) => t.ua) : [],
    mocks: SEALED_SETS.filter((s) => tests === 'both' || s.exam === tests).map((s) => ({ id: s.id, exam: s.exam, week: s.week, done: setUsed(s, inp.attempts) })),
    // games: minutes a day this programme week, counted as in the week in short (lib/summary)
    games: row ? (() => {
      const days = Math.max(1, Math.round((Date.parse(inp.today) - Date.parse(row.w.start)) / 86_400_000) + 1)
      const gm = extra.games.filter((g) => g.day >= row.w.start && g.day <= inp.today).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0)
      return { avg: Math.round(gm / days), norm: NORM.gamesDaily }
    })() : null,
    student: { good: student.good, work: student.work, emptyGood: student.emptyGood, emptyWork: student.emptyWork },
    areas: [...sum.good, ...sum.work].filter((l) => l.area === 'Добре йде' || l.area === 'Найбільше помилок'),
  }
}
export type ParentSnapshot = ReturnType<typeof parentSnapshot>
