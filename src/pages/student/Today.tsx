import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useAccess, useAllWords, useAttempts, useGames, useLocalResults, useLocalWeekStatus, useLogs, useProgressMap, useSettings, useTheoryMarks, useToday } from '../../lib/hooks'
import ProgressPanel from '../../ui/ProgressPanel'
import { secretsTotal, theoryTopics } from '../../lib/theory'
import { WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { GRAMMAR } from '../../content/grammar'
import { mcqByType, wfById, typesWithItems } from '../../lib/items'
import { attemptedBetween } from '../../lib/practice'
import { typeById } from '../../lib/taskTypes'
import type { ItemAttempt, TheoryMark, WordProgress } from '../../lib/types'
import { currentWeek, getWeeks, nextExam, programProgress, weekTitle, type Week } from '../../lib/program'
import { fmtEn, daysBetween } from '../../lib/dates'
import { wordStats, paceInfo, streakOf, newWordsOn, reviewsOn } from '../../lib/stats'
import { buildQueue } from '../../lib/queue'
import { PACKS } from '../../lib/words'
import { SECTIONS, sectionItems, shelfUnits, unitState } from '../../lib/sections'
import { Card, Ua, Pill } from '../../ui/kit'
import Donut from '../../ui/Donut'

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
  const access = useAccess(sid, profile!.role === 'teacher')
  const marks = useTheoryMarks(sid)
  const results = useLocalResults(sid)
  const sec = secretsTotal(marks)

  const weeks = getWeeks(settings.attempt2)
  const week = currentWeek(today, settings.attempt2)
  const upcoming = week ?? weeks.find((w) => w.start > today) ?? null
  const exam = nextExam(today, settings.attempt1, settings.attempt2)
  const stats = wordStats(words, map, today)
  const { pace, goal } = paceInfo(stats, today)
  const newToday = newWordsOn(logs, today)
  const queue = buildQueue({ set: 'today', words, map, today, weekN: week?.n ?? null, newLeftToday: goal - newToday, isOpen: access.isOpen })
  const reviewsDue = queue.filter((q) => q.kind !== 'new').length
  const newLeft = queue.filter((q) => q.kind === 'new').length
  const streak = streakOf(logs, games, today, attempts)
  const progress = programProgress(today, settings.attempt2)
  const goalDone = newToday >= goal && reviewsDue === 0
  const comment = upcoming ? weekStatus.find((w) => w.week_n === upcoming.n)?.comment : undefined
  const gamesToday = games.filter((g) => g.day === today).length

  return (
    <div className="flex flex-col gap-6">
      {/* hero */}
      <section className="grid gap-6 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div>
          <div className="eyebrow mb-3">{fmtEn(today)} · {upcoming ? (week ? weekTitle(upcoming, 'en') : `Starts ${fmtEn(upcoming.start)}`) : 'Program'}</div>
          <h1 className="h-display text-5xl md:text-7xl">Hi, {profile!.name}<span className="text-orange">.</span></h1>
          <p className="mt-3 max-w-lg text-lg font-semibold">{greeting(streak, goalDone)}</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Card className="text-center"><div className="h-display text-3xl">{streak}</div><div className="text-[11px] font-bold uppercase">day streak</div></Card>
          <Card className="text-center"><div className="h-display text-3xl">{stats.known + stats.learned}</div><div className="text-[11px] font-bold uppercase">words done</div></Card>
          <Link to="/train/c/theory"><Card className="h-full text-center"><div className="h-display text-3xl">{sec.got}<span className="text-lg text-muted">/{sec.total}</span></div><div className="text-[11px] font-bold uppercase">secrets got</div></Card></Link>
          {exam && <div className="col-span-3 text-right text-xs font-semibold text-muted">Best result counts · <span lang="uk">зараховується кращий із двох</span></div>}
        </div>
      </section>

      <ProgressPanel input={{ today, attempt1: settings.attempt1, attempt2: settings.attempt2, attempts, progress: map, marks, results }} />

      <div className="rule" />

      {/* today's plan */}
      <section className="grid gap-4 md:grid-cols-3">
        <Card tone={goalDone ? 'matcha' : 'orange'} className="flex flex-col justify-between gap-5 md:col-span-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider">Today · words</div>
            {goalDone ? (
              <>
                <div className="h-display mt-2 text-4xl">Done for today ✓</div>
                <p className="mt-2 font-semibold">{newToday} new words · all reviews done. Small win — it adds up.</p>
                <p className="text-sm opacity-80" lang="uk">Хочеш ще? Можна взяти наступні слова з набору або зіграти.</p>
              </>
            ) : (
              <>
                <div className="h-display mt-2 text-4xl">
                  {reviewsDue > 0 && <>{reviewsDue} to review</>}
                  {reviewsDue > 0 && newLeft > 0 && <> · </>}
                  {newLeft > 0 && <>{newLeft} new</>}
                  {reviewsDue === 0 && newLeft === 0 && <>All caught up</>}
                </div>
                <p className="mt-2 font-semibold">Goal: {goal} new words a day · {newToday}/{goal} today</p>
                <p className="text-sm opacity-80" lang="uk">≈ {pace ? pace.toFixed(1) : '—'} слова на день до 29.01, щоб пройти всі {stats.total}</p>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {queue.length > 0 && <Link to="/study?set=today" className="btn btn-dark">Start cards →</Link>}
            {goalDone && <Link to="/words" className="btn btn-dark">More words</Link>}
            <Link to="/play" className="btn btn-ghost border-ink text-ink">Quick game</Link>
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Words · goal {stats.total}</div>
          <div className="flex items-center gap-4">
            <Donut total={stats.total} center={`${stats.known + stats.learned}`} sub={`of ${stats.total} done`} parts={[
              { value: stats.known, color: 'var(--fg)', label: 'Knew it' },
              { value: stats.learned, color: 'var(--color-matcha)', label: 'Learned' },
              { value: stats.notYet, color: 'var(--color-orange)', label: 'Not yet' },
            ]} />
            <ul className="flex flex-col gap-1.5 text-sm font-semibold">
              <li><Dot c="var(--fg)" />Knew it · <b>{stats.known}</b></li>
              <li><Dot c="var(--color-matcha)" />Learned · <b>{stats.learned}</b></li>
              <li><Dot c="var(--color-orange)" />Not yet · <b>{stats.notYet}</b></li>
              <li><Dot c="transparent" />New · <b>{stats.fresh}</b></li>
            </ul>
          </div>
          <div className="mt-auto flex gap-2 text-sm">
            <Link to="/add" className="btn btn-ghost flex-1 !min-h-10">+ Add a word</Link>
          </div>
          {gamesToday > 0 && <div className="text-xs font-bold text-muted">{gamesToday} game{gamesToday > 1 ? 's' : ''} played today</div>}
        </Card>
      </section>

      {upcoming && <WeekCard w={upcoming} isCurrent={!!week} today={today} comment={comment} attempts={attempts} map={map} marks={marks} />}
    </div>
  )
}

/** Strategy games that are part of a week's plan (same weeks as on the Train page). */
const STRATEGY = [
  { key: 's-bet', week: 1, label: 'Bet or pass', to: '/train/bet', ctx: 'bet' },
  { key: 's-clock', week: 2, label: 'Clock challenge', to: '/train/clock', ctx: 'clock' },
  { key: 's-mix', week: 2, label: 'Daily mix', to: '/train/mix', ctx: 'mix' },
] as const

function WeekCard({ w, isCurrent, today, comment, attempts, map, marks }: { w: Week; isCurrent: boolean; today: string; comment?: string; attempts: ItemAttempt[]; map: Map<string, WordProgress>; marks: Map<string, TheoryMark> }) {
  const pack = w.homework.pack ? PACKS.find((p) => p.pack === w.homework.pack) : null
  const daysLeft = daysBetween(today, w.end)
  const hw = w.homework
  const group = (Object.keys(WF_GROUPS) as WfGroup[]).find((g) => WF_GROUPS[g].week === w.n)
  const wfDone = attemptedBetween(attempts, w.start, w.end, (a) => !!wfById(a.item_id))
  const topics = GRAMMAR.filter((g) => g.week === w.n)
  const secs = SECTIONS.filter((sec) => sectionItems(sec).some((i) => i.week === w.n))
  const hasTrainers = !!group || topics.length > 0 || secs.length > 0 || STRATEGY.some((x) => x.week === w.n)
  /** distinct texts (a short text = one item; a long/gap text = one set) worked on this week */
  const textsDone = (types: string[]) => {
    const ids = new Set(attempts.filter((a) => a.day >= w.start && a.day <= w.end).map((a) => a.item_id))
    const keys = new Set<string>()
    for (const t of types) for (const i of mcqByType(t)) if (ids.has(i.id)) keys.add(i.set ?? i.id)
    return keys.size
  }
  const seen = new Set(attempts.map((a) => a.item_id))
  const theory = theoryTopics().filter((t) => t.week === w.n)
  const norms: NormItem[] = [
    ...(theory.length ? [{ key: 'theory', n: theory.length, done: theory.filter((t) => marks.get(t.id)?.status === 'got').length, en: 'secrets & theory · got it', ua: 'тем тижня з позначкою «Got it»', to: '/train' }] : []),
    ...(pack ? [{ key: 'words', n: pack.words.length, done: pack.words.filter((x) => { const st = map.get(x.id)?.status; return st === 'known' || st === 'learned' }).length, en: `words · pack ${pack.pack}`, ua: pack.title, to: '/words' }] : []),
    ...(hw.wordBuilding > 0 ? [{ key: 'wf', n: hw.wordBuilding, done: group ? wfDone : 0, en: 'word formation', ua: 'вправи на словотвір', to: group ? `/train/wf?group=${group}` : '/train' }] : []),
    ...(hw.listening > 0 ? [{ key: 'listening', n: hw.listening, done: textsDone(['en_listening']), en: 'listenings', ua: 'аудіювання', to: '/train/drill/en_listening' }] : []),
    ...(hw.reading > 0 ? [{ key: 'reading', n: hw.reading, done: textsDone(['en_short_texts', 'en_long_text']), en: 'reading texts', ua: 'тексти для читання', to: '/train/drill/en_long_text' }] : []),
    ...(hw.gapTexts > 0 ? [{ key: 'gaptexts', n: hw.gapTexts, done: textsDone(['en_gap_text']), en: 'gap texts', ua: 'тексти з пропусками', to: '/train/drill/en_gap_text' }] : []),
  ]
  const distinct = (ids: string[]) => ids.filter((id) => seen.has(id)).length
  const trainers: TrainerItem[] = [
    ...(group ? [{ key: 'wf', label: 'Word formation', to: `/train/wf?group=${group}`, done: wfDone, n: hw.wordBuilding || 20 }] : []),
    ...topics.map((t) => ({ key: t.id, label: t.title, to: `/train/grammar/${t.id}`, done: distinct(t.items.map((i) => i.id)), n: Math.min(8, t.items.length) })),
    ...STRATEGY.filter((x) => x.week === w.n).map((x) => ({ key: x.key, label: x.label, to: x.to, done: Math.min(10, attempts.filter((t) => t.context === x.ctx).length), n: 10 })),
    ...secs.map((sec) => {
      const items = sectionItems(sec).filter((i) => i.week === w.n)
      // straight to the first unfinished text of this week
      const weekUnits = sec.shelves.flatMap((sh) => shelfUnits(sh)).filter((u) => u.week === w.n)
      const next = weekUnits.find((u) => unitState(u, attempts).state !== 'done') ?? weekUnits[0]
      return { key: sec.id, label: `${sec.exam === 'gap' ? 'GAP' : 'English'} · ${sec.title}`, to: next?.to ?? `/train/c/${sec.exam}`, done: distinct(items.map((i) => i.id)), n: items.length }
    }),
  ]
  const day = daysBetween(w.start, today) + 1
  const attn = isCurrent ? needsAttention(norms, day) : new Set<string>()
  const attnT = isCurrent ? needsAttention(trainers, day) : new Set<string>()
  return (
    <section className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <Card>
        <div className="flex items-baseline justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">{isCurrent ? 'This week' : 'Coming up'} · {fmtEn(w.start)}–{fmtEn(w.end)}</div>
          {isCurrent && <Pill>{daysLeft + 1} day{daysLeft ? 's' : ''} left</Pill>}
        </div>
        <h2 className="h-title mt-2 text-3xl">{weekTitle(w, 'en')}</h2>
        <dl className="mt-4 divide-y divide-line">
          <Row k="Grammar" en={w.grammar.en} />
          <Row k="Word formation" en={w.wordBuilding.en} />
          <Row k="English skill" en={w.engSkill.en} />
          <Row k="GAP skill" en={w.gapSkill.en} />
        </dl>
        {comment && (
          <div className="mt-4 rounded-2xl bg-orange-100 p-3 text-ink">
            <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">From Anastasia</div>
            <p className="hand text-2xl leading-tight">{comment}</p>
          </div>
        )}
      </Card>
      <Card tone="line" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted">Weekly plan</div>
          <div className="text-xs font-bold text-muted">{norms.filter((x) => x.done >= x.n).length}/{norms.length} done</div>
        </div>
        <ul className="grid grid-cols-2 gap-2">
          {norms.map((x) => <Norm {...x} key={x.key} attention={attn.has(x.key)} />)}
        </ul>
        {hasTrainers && (
          <div className="flex flex-col gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-muted">Trainers for this week</div>
            <div className="flex flex-wrap gap-2">
              {trainers.map((t) => <TrainerChip {...t} key={t.key} attention={attnT.has(t.key)} />)}
            </div>
          </div>
        )}
        {hw.note && <p className="font-semibold">{hw.note.en} <Ua className="text-sm">· {hw.note.ua}</Ua></p>}
        {w.checkpoint.link && <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-matcha-100 p-3 text-sm font-semibold text-ink">
          <span>✦ Test of the week: {w.checkpoint.en}</span>
          {w.checkpoint.link && (w.checkpoint.link.startsWith('http')
            ? <a href={w.checkpoint.link} target="_blank" rel="noreferrer" className="btn btn-dark !min-h-9 text-xs">Open test ↗</a>
            : <Link to={w.checkpoint.link} className="btn btn-dark !min-h-9 text-xs">Start →</Link>)}
        </div>}
      </Card>
    </section>
  )
}

const Row = ({ k, en }: { k: string; en: string }) => (
  <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-2.5 text-sm">
    <dt className="font-bold">{k}</dt><dd className="font-semibold text-muted">{en}</dd>
  </div>
)
interface NormItem { key: string; n: number; done: number; en: string; ua: string; to: string }
interface TrainerItem { key: string; label: string; to: string; done: number; n: number }

/** What needs her attention: not started while others are moving (or the week is under way),
 *  or barely started while everything else is nearly done. At most two, so it stays a signal. */
function needsAttention(list: Array<{ key: string; done: number; n: number }>, day: number): Set<string> {
  const r = list.map((x) => ({ key: x.key, ratio: x.n ? Math.min(1, x.done / x.n) : 1 }))
  const started = r.some((x) => x.ratio > 0)
  const picks = r.filter((x) => {
    if (x.ratio >= 1) return false
    if (x.ratio === 0) return started || day >= 3
    return x.ratio < 0.34 && r.every((o) => o.key === x.key || o.ratio >= 0.66)
  }).sort((a, b) => a.ratio - b.ratio).slice(0, 2)
  return new Set(picks.map((x) => x.key))
}

/** grey = not started · orange = in progress · matcha ✓ = done · pulsing = start here */
const Check = ({ done, n }: { done: number; n: number }) => {
  const r = Math.min(1, n ? done / n : 0)
  if (r >= 1) return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-matcha text-xs font-black text-ink">✓</span>
  const C = 2 * Math.PI * 9
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90" aria-label={`${done} of ${n}`}>
      <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3" className="stroke-grey-300 dark:stroke-ink-700" />
      {r > 0 && <circle cx="12" cy="12" r="9" fill="none" stroke="var(--color-orange)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${Math.max(2, r * C)} ${C}`} />}
    </svg>
  )
}

const Norm = ({ n, en, ua, done, to, attention }: NormItem & { attention: boolean }) => {
  const state = done >= n ? 'done' : done > 0 ? 'doing' : 'todo'
  return (
    <li>
      <Link to={to} className={`flex h-full flex-col gap-1 rounded-2xl border p-3 transition hover:-translate-y-0.5 ${state === 'done' ? 'border-matcha bg-matcha/15' : 'border-line'} ${attention ? 'attn border-orange' : ''}`}>
        <div className="flex items-start justify-between gap-2">
          <div className={`h-display text-3xl tabular-nums ${state === 'todo' ? 'text-muted' : state === 'doing' ? 'text-accent' : ''}`}>{Math.min(done, n)}<span className="text-lg text-muted">/{n}</span></div>
          <Check done={done} n={n} />
        </div>
        <div className={`text-sm font-bold ${state === 'todo' ? 'text-muted' : ''}`}>{en} →</div>
        <div className="text-xs text-muted" lang="uk">{ua}</div>
        {attention && <div className="text-[11px] font-black uppercase tracking-wider text-accent">Start here</div>}
      </Link>
    </li>
  )
}

const TrainerChip = ({ label, to, done, n, attention }: TrainerItem & { attention: boolean }) => {
  const state = done >= n ? 'done' : done > 0 ? 'doing' : 'todo'
  return (
    <Link to={to} className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold ${state === 'done' ? 'bg-matcha text-ink' : state === 'doing' ? 'border-2 border-orange' : 'border border-line text-muted'} ${attention ? 'attn' : ''}`}>
      {state === 'done' && <span>✓</span>}{label}{state === 'doing' && <span className="text-xs tabular-nums text-accent">{done}/{n}</span>}
    </Link>
  )
}
const Dot = ({ c }: { c: string }) => <span className="mr-1.5 inline-block h-2 w-2 rounded-full border border-line align-middle" style={{ background: c }} />

function greeting(streak: number, done: boolean) {
  if (done) return 'Today’s goal is done. Everything else is a bonus.'
  if (streak >= 7) return `${streak} days in a row. That’s a habit now.`
  if (streak >= 2) return `${streak} days in a row — keep the rhythm, not the pressure.`
  return 'A few minutes today is enough to move forward.'
}
