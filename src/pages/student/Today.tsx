import { mathsOn } from '../../lib/mathWords'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { planOf } from '../../lib/wordPlan'
import { withDict } from '../../lib/dictionary'
import { examPlan, MODE_UA, TESTS_UA } from '../../lib/info'
import WeekSummary from '../../ui/WeekSummary'
import { weekSummary } from '../../lib/summary'
import { growthPoints } from '../../lib/practice'
import { reviewMcq, reviewWf } from '../../lib/items'
import { useSession } from '../../app/session'
import { useAccess, useAllWords, useAttempts, useGames, useLocalResults, useLocalWeekStatus, useLogs, useProgressMap, useSettings, useTheoryMarks, useToday, useWorkoutMarks } from '../../lib/hooks'
import ProgressPanel from '../../ui/ProgressPanel'
import { preparation } from '../../lib/readiness'
import { saveReportSnapshot } from '../../lib/reportSnapshot'
import { parentSnapshot } from '../../lib/parentReport'
import { statusOf } from '../../lib/status'
import WeekTodo from '../../ui/WeekTodo'
import ReminderNudge from '../../ui/ReminderNudge'
import { readInfo } from '../../lib/info'
import { useWeekTodo } from '../../lib/todo'
import { planStatus } from '../../lib/progress'
import { dailyPortion, perDayOf } from '../../lib/dailyWords'
import { secretsTotal } from '../../lib/theory'
import { currentWeek, getWeeks, nextExam, weekTitle } from '../../lib/program'
import { fmtEn } from '../../lib/dates'
import { wordStats, streakOf, newWordsOn } from '../../lib/stats'
import { buildQueue } from '../../lib/queue'
import { Card, Pill } from '../../ui/kit'

export default function Today() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const words = useAllWords(sid)
  const map = useProgressMap(sid)
  const logs = useLogs(sid)
  const games = useGames(sid)
  const weekStatus = useLocalWeekStatus(sid)
  const attempts = useAttempts(sid) ?? []
  const workoutMarks = useWorkoutMarks(sid) ?? []
  const access = useAccess(sid, profile!.role === 'teacher')
  const marks = useTheoryMarks(sid)
  const results = useLocalResults(sid)
  const pin = { today, attempt1: settings.attempt1, attempt2: settings.attempt2, packs: planOf(settings).packs, maths: mathsOn(settings), perDay: perDayOf(settings), attempts, progress: map, marks, results }
  // the same readiness number goes to the parents' report (saved once the local data has settled)
  const prepTotal = preparation(pin).total
  const parentSummary = JSON.stringify(parentSnapshot(pin, { logs, games, workout: workoutMarks, customCount: words.filter((w) => w.pack === 'mine').length, gap: readInfo(settings)?.tests !== 'en' }, readInfo(settings)?.tests ?? 'both'))
  useEffect(() => { const t = setTimeout(() => saveReportSnapshot(sid, prepTotal, JSON.parse(parentSummary)), 4000); return () => clearTimeout(t) }, [sid, prepTotal, parentSummary])
  const acc = useAccess(sid, profile!.role === 'teacher')
  const ps = planStatus({ today, attempt1: settings.attempt1, attempt2: settings.attempt2, packs: planOf(settings).packs, maths: mathsOn(settings), perDay: perDayOf(settings), attempts, progress: map, marks, results })
  const sec = secretsTotal(marks)
  const todo = useWeekTodo()

  const weeks = getWeeks(settings.attempt2)
  const week = currentWeek(today, settings.attempt2)
  const upcoming = week ?? weeks.find((w) => w.start > today) ?? null
  const ep = examPlan(settings)
  const exam = nextExam(today, settings.attempt1, ep.attempts === 1 ? settings.attempt1 : settings.attempt2)
  const stats = wordStats(words, map, today)
  const portion = dailyPortion(sid, today, logs, perDayOf(settings))
  const goal = portion.allowance
  const newToday = newWordsOn(logs, today)
  const queue = buildQueue({ set: 'today', words: withDict(words, map), map, today, weekN: week?.n ?? null, newLeftToday: goal - newToday, isOpen: access.isOpen })
  const reviewsDue = queue.filter((q) => q.kind !== 'new').length
  const streak = streakOf(logs, games, today, attempts)
  const goalDone = portion.left === 0 && reviewsDue === 0
  const comment = upcoming ? weekStatus.find((w) => w.week_n === upcoming.n)?.comment : undefined

  return (
    <div className="flex flex-col gap-6">
      {/* hero */}
      <section className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div>
          <div className="eyebrow mb-3">{fmtEn(today)} · {upcoming ? (week ? weekTitle(upcoming, 'en') : `Starts ${fmtEn(upcoming.start)}`) : 'Program'}</div>
          <h1 className="h-display text-5xl md:text-7xl">Hi, {profile!.name}<span className="text-orange">.</span></h1>
          {/* the same pills as on her page in the teacher's account */}
          {(() => { const i = readInfo(settings); return i?.mode || i?.tests ? <div className="mt-2 flex flex-wrap gap-1.5" lang="uk">{i.mode && <Pill tone={i.mode === 'teacher' ? 'matcha' : 'line'}>{MODE_UA[i.mode]}</Pill>}{i.tests && <Pill tone="line">{TESTS_UA[i.tests]}</Pill>}</div> : null })()}
          <p className="mt-3 max-w-xl text-lg font-semibold">{todo.todayMin ? <>Today ≈ {todo.todayMin} min: {[todo.words.done ? '' : `${portion.allowance} words`, todo.todayRows.length ? `${todo.todayRows.length} ${todo.todayRows.length === 1 ? 'task' : 'tasks'}` : '', todo.gamesLeft ? 'games' : ''].filter(Boolean).join(' + ')}. Everything else is a bonus.</> : <>Today’s portion is done ✓ Everything else is a bonus.</>}</p>
          <p className="hand mt-2 text-2xl leading-tight text-accent" lang="uk">{greeting(streak, goalDone)}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Card tone="matcha" className="text-center"><div className="h-display text-3xl">{streak}</div><div className="text-[11px] font-bold uppercase">day streak</div></Card>
          <Link to="/train/c/theory"><Card tone="grey" className="h-full text-center"><div className="h-display text-3xl">{sec.got}<span className="text-lg opacity-60">/{sec.total}</span></div><div className="text-[11px] font-bold uppercase">secrets got</div></Card></Link>
          {!ep.dateKnown ? <Card tone="orange" className="text-center"><div className="h-display text-3xl">?</div><div className="text-[11px] font-bold uppercase">exam date not set</div></Card>
            : exam ? <Card tone="orange" className="text-center"><div className="h-display text-3xl tabular-nums">{exam.days}</div><div className="text-[11px] font-bold uppercase">days to the exam</div></Card> : <Card className="text-center"><div className="h-display text-3xl">✓</div><div className="text-[11px] font-bold uppercase">exams done</div></Card>}
        </div>
      </section>

      <ProgressPanel collapsible input={pin} exam={ep} extra={{ logs, games, customCount: 0, workout: workoutMarks }} />

      {comment && (
        <div className="rounded-2xl bg-orange-100 p-4 text-ink">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-orange-700"><span className="h-1.5 w-1.5 rounded-full bg-orange" />From Anastasia</div>
          <p className="hand text-2xl leading-tight">{comment}</p>
        </div>
      )}

      <ReminderNudge userId={sid} />
      <WeekTodo onPlan={statusOf(pin, { logs, games, workout: workoutMarks }).key === 'ok'} aside={<>
        <WeekSummary stack s={weekSummary(pin, { logs, games, workout: workoutMarks, customCount: words.filter((w) => w.pack === 'mine').length, gap: readInfo(settings)?.tests !== 'en' }, planStatus(pin), 'student')} />
      </>} />
    </div>
  )
}

function greeting(streak: number, done: boolean) {
  if (done) return 'Nice work today!'
  if (streak >= 7) return `${streak} days in a row. That’s a habit now.`
  if (streak >= 2) return `${streak} days in a row — keep the rhythm, not the pressure.`
  return 'A few minutes today is enough to move forward.'
}
