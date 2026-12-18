import { createContext, useContext, useMemo, useState } from 'react'
import ItemReview from '../pages/teacher/ItemReview'
import type { StudentSettings, ReviewLog, GameSession, TheoryMark } from '../lib/types'
import { useSession } from '../app/session'
import { useAttempts, useGames, useLogs, useSettings, useTheoryMarks, useToday, useWorkoutMarks } from '../lib/hooks'
import { timeSplit } from '../lib/timeSplit'
import { getWeeks, type Week } from '../lib/program'
import { addDays } from '../lib/dates'
import { mcqById, statKey } from '../lib/items'
import { labelOf } from '../lib/insights'
import { readInfo } from '../lib/info'
import { fmtMin, KINDS } from '../pages/teacher/Activity'
import type { ItemAttempt } from '../lib/types'
import { useSingleOpen } from './singleOpen'

/* The student's own numbers, kept simple: how much time she really spent (day by day), and how accurate she was
   this week compared with the last one — with one short line on why a section went down and what to do. */

type TimeData = { attempts: ItemAttempt[]; workout: ItemAttempt[]; logs: ReviewLog[]; games: GameSession[]; marks: TheoryMark[] }
/** The teacher's page of a student gives her data here: the same cards show the student's numbers (and, for the teacher, her mistakes). */
export const StatsSource = createContext<{ data: TimeData; settings: StudentSettings; today: string; teacher: true } | null>(null)

function useMyTime() {
  const { profile } = useSession()
  const sid = profile!.id
  const attempts = useAttempts(sid) ?? []
  const workout = useWorkoutMarks(sid) ?? []
  const logs = useLogs(sid)
  const games = useGames(sid)
  const marks = useTheoryMarks(sid)
  const settings = useSettings(sid)
  const today = useToday()
  const own = useMemo(() => ({ attempts, workout, logs, games, marks: [...marks.values()] }), [attempts, workout, logs, games, marks])
  const src = useContext(StatsSource)
  return src ? { data: src.data, attempts: src.data.attempts, settings: src.settings, today: src.today, teacher: true } : { data: own as unknown as TimeData, attempts, settings, today, teacher: false }
}

/** One line on the path card: today and this week, always visible. */
export function MyTimeLine({ week }: { week: Week | null }) {
  const { data, today } = useMyTime()
  const t = timeSplit(data, today, today).total
  const w = week ? timeSplit(data, week.start, today < week.end ? today : week.end).total : 0
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 text-sm font-bold opacity-90" lang="uk">
      <span>⏱ сьогодні на платформі <span className="tabular-nums text-orange">{fmtMin(t)}</span></span>
      {week && <span className="text-xs font-semibold opacity-70">· за тиждень {fmtMin(w)}</span>}
    </div>
  )
}

const SECTIONS = [
  { id: 'listening', label: 'Listening', exam: 'en', only: (k: string) => k === 'en_listening' },
  { id: 'reading', label: 'Reading', exam: 'en', only: (k: string) => k === 'en_long_text' || k === 'en_short_texts' },
  { id: 'uoe', label: 'Use of English', exam: 'en', only: (k: string) => k.startsWith('grammar:') || k === 'en_gap_text' || k === 'en_sentence_gap' || k === 'en_word_formation' },
  { id: 'gapv', label: 'GAP · Verbal', exam: 'gap', only: (k: string) => GAP_VERBAL.has(k) },
  { id: 'gapa', label: 'GAP · Analytical', exam: 'gap', only: (k: string) => k.startsWith('gap_') && !GAP_VERBAL.has(k) },
] as const
const GAP_VERBAL = new Set(['gap_sentence_completion', 'gap_analogies', 'gap_syn_ant', 'gap_odd_part', 'gap_short_texts', 'gap_long_text'])

/** Where the mistakes of a section are: a task type (long vs short recordings apart) or a grammar topic. */
const partOf = (a: ItemAttempt) => {
  const k = statKey(a.item_id)
  if (k === 'en_listening') return mcqById(a.item_id)?.set ? 'довгі записи' : 'короткі записи'
  if (k === 'en_long_text' || k === 'gap_long_text') return 'довгий текст'
  if (k === 'en_short_texts' || k === 'gap_short_texts') return 'короткі тексти'
  return labelOf(k)
}

/** A short, kind explanation of a change: what fell, where, and what to do. */
function why(now: ItemAttempt[], before: ItemAttempt[], diff: number, teacher = false): string {
  if (diff >= 5) return teacher ? `Росте: +${diff} п.п. проти минулого тижня — тема засвоюється.` : 'Росте — так тримати.'
  if (diff > -5) return teacher ? 'Стабільно, без суттєвих змін проти минулого тижня.' : 'Тримається на тому ж рівні.'
  const wrong = new Map<string, { w: number; n: number }>()
  for (const a of now) { const p = partOf(a); const r = wrong.get(p) ?? { w: 0, n: 0 }; r.n++; if (!a.correct) r.w++; wrong.set(p, r) }
  const top = [...wrong.entries()].sort((x, y) => y[1].w - x[1].w)[0]
  if (!top || !top[1].w) return teacher ? `Нижче на ${-diff} п.п., але без явного місця помилок.` : 'Трохи нижче, ніж минулого тижня.'
  const [part, r] = top
  const isNew = !before.some((a) => partOf(a) === part)
  if (isNew) return teacher ? `Падіння через нову тему «${part}»: ${r.w} помилок з ${r.n}. Варто перевірити, чи зрозуміле правило.` : `Нова тема «${part}»: тут ${r.w} помилок з ${r.n}. Нове спершу завжди нижче — підтягни цю тему, і відсоток повернеться.`
  if (part === 'довгі записи' || part === 'довгий текст') return teacher ? `Мінус ${-diff} п.п.: найбільше помилок — ${part} (${r.w} з ${r.n}). Можливо, втрачає увагу ближче до кінця — варто розібрати на занятті.` : `Найбільше помилок — ${part} (${r.w} з ${r.n}). Довгий не легший за короткий: слухай і читай так само уважно до кінця.`
  return teacher ? `Мінус ${-diff} п.п.: найбільше помилок — «${part}» (${r.w} з ${r.n}). Кандидат для розбору на занятті — помилки нижче.` : `Найбільше помилок — «${part}» (${r.w} з ${r.n}). Це місце, яке варто підтягнути цього тижня.`
}

/** The weeks so far and the chosen one (each card has its own ‹ week ›). */
function useWeekNav() {
  const { settings, today } = useMyTime()
  const weeks = useMemo(() => { const ws = getWeeks(settings.attempt2).filter((w) => w.start <= today); return ws.length ? ws : getWeeks(settings.attempt2).slice(0, 1) }, [settings.attempt2, today])
  const [wi, setWi] = useState(weeks.length - 1)
  const i = Math.min(wi, weeks.length - 1)
  const nav = (
    <div className="flex items-center gap-1 text-xs font-bold">
      <button onClick={() => setWi(Math.max(0, i - 1))} disabled={i <= 0} aria-label="Попередній тиждень" className="grid h-7 w-7 place-items-center rounded-full border border-line disabled:opacity-30">‹</button>
      <span className="rounded-full bg-fg px-3 py-1 text-bg">Week {weeks[i].n}</span>
      <button onClick={() => setWi(Math.min(weeks.length - 1, i + 1))} disabled={i >= weeks.length - 1} aria-label="Наступний тиждень" className="grid h-7 w-7 place-items-center rounded-full border border-line disabled:opacity-30">›</button>
    </div>
  )
  return { w: weeks[i], prev: i > 0 ? weeks[i - 1] : null, nav }
}

/** Активність: time day by day, by kind (tasks, words, theory, games), and the week's score. */
export function MyActivity({ scoreOf, bare = false }: { scoreOf?: (w: Week) => number; bare?: boolean } = {}) {
  const { data, today } = useMyTime()
  const { w, prev, nav } = useWeekNav()
  const days: string[] = []
  for (let d = w.start; d <= w.end; d = addDays(d, 1)) days.push(d)
  const per = days.map((d) => { const t = timeSplit(data, d, d); return { d, t, future: d > today } })
  const total = per.reduce((m, p) => m + p.t.total, 0)
  const max = Math.max(45, ...per.map((p) => p.t.total))
  const wd = (d: string) => ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(d + 'T12:00:00').getDay()]
  const kindOf = (t: (typeof per)[number]['t'], k: string) => (k === 'tasks' ? t.long.min + t.short.min + t.rest.min : k === 'words' ? t.words.min : k === 'theory' ? t.theory.min : t.games.min)
  const [sel, setSel] = useState<string | null>(null)
  const day = per.find((p) => p.d === sel)
  // a tap on a day: that day's minutes by kind; otherwise the week
  const sum = (k: string) => (day ? kindOf(day.t, k) : per.reduce((m, p) => m + kindOf(p.t, k), 0))
  const active = per.filter((p) => p.t.total > 0.5)
  const avg = active.length ? total / active.length : 0
  return (
    <div className="rounded-3xl border border-line bg-card p-5" lang="uk">
      <div className="flex flex-wrap items-center justify-between gap-2">{bare ? <span /> : <div className="h-title text-xl">Активність</div>}{nav}</div>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 text-sm font-semibold"><span>За тиждень: <b className="tabular-nums">{fmtMin(total)}</b></span>{scoreOf && <span>Бали тижня: <b className="tabular-nums">{scoreOf(w)}/100</b>{prev ? <span className="text-xs text-muted"> · week {prev.n}: {scoreOf(prev)}</span> : null}</span>}</div>
      <div className="relative mt-2 flex items-end gap-1">
        {/* the dashed line: her average on the days she practised */}
        {avg > 0 && <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-fg/40" style={{ bottom: `calc(${(avg / max) * 7}rem + 1.25rem)` }} title={`в середньому ${fmtMin(avg)}`} />}
        {per.map((p) => (
          <button key={p.d} disabled={p.future} onClick={() => setSel(sel === p.d ? null : p.d)} className={`flex min-w-0 flex-1 flex-col items-center gap-1 ${p.future ? 'opacity-30' : ''}`} title={fmtMin(p.t.total)}>
            <span className={`min-h-7 text-center text-[10px] font-black leading-tight tabular-nums ${p.t.total ? '' : 'opacity-0'}`}>{fmtMin(p.t.total)}</span>
            <div className={`flex h-28 w-full flex-col-reverse overflow-hidden rounded-t-md ${sel === p.d ? 'ring-2 ring-orange' : ''}`}>
              {p.t.total < 0.5 ? <div className="h-1 w-full rounded bg-grey-200 dark:bg-ink-800" />
                : KINDS.map((k) => { const v = k.id === 'tasks' ? p.t.long.min + p.t.short.min + p.t.rest.min : k.id === 'words' ? p.t.words.min : k.id === 'theory' ? p.t.theory.min : p.t.games.min; return v > 0.3 ? <div key={k.id} style={{ height: `${Math.max(4, (v / max) * 100)}%`, background: k.color }} /> : null })}
            </div>
            <span className={`text-[10px] font-bold ${sel === p.d ? 'rounded-full bg-orange px-1.5 text-ink' : p.d === today ? 'text-accent' : 'text-muted'}`}>{wd(p.d)}</span>
          </button>
        ))}
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2 text-[11px] font-semibold text-muted"><span>┄ у середньому {fmtMin(avg)} за день занять · натисни на день</span>{day && <button onClick={() => setSel(null)} className="underline">увесь тиждень</button>}</div>
      <div className="mt-2 text-xs font-bold">{day ? `${wd(day.d)} ${day.d.slice(8)}.${day.d.slice(5, 7)} · ${fmtMin(day.t.total)}` : `Week ${w.n} · ${fmtMin(total)}`}</div>
      <ul className="mt-1 grid grid-cols-2 gap-1.5 text-xs">
        {KINDS.map((k) => <li key={k.id} className="flex items-center justify-between gap-2 rounded-xl bg-grey-200/50 px-2.5 py-1.5 dark:bg-ink-800"><span className="flex items-center font-bold"><span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: k.color }} />{k.label}</span><b className="tabular-nums">{fmtMin(sum(k.id))}</b></li>)}
      </ul>
    </div>
  )
}

/** Точність: % right by section this week vs the last one; a tap — why it changed. The teacher also sees the mistakes. */
export function MyAccuracy({ bare = false }: { bare?: boolean } = {}) {
  const { attempts, settings, teacher } = useMyTime()
  const tests = readInfo(settings)?.tests ?? 'both'
  const { w, prev, nav } = useWeekNav()
  const answered = attempts.filter((a) => !a.item_id.startsWith('ww:') && !a.skipped)
  const inW = (x: Week | null) => (a: ItemAttempt) => !!x && a.day >= x.start && a.day <= x.end
  const nowA = answered.filter(inW(w)), beforeA = prev ? answered.filter(inW(prev)) : []
  const pct = (xs: ItemAttempt[]) => (xs.length ? xs.filter((a) => a.correct).length / xs.length : null)
  const tiles = SECTIONS.filter((s) => tests === 'both' || s.exam === tests).map((s) => {
    const now = nowA.filter((a) => s.only(statKey(a.item_id))), before = beforeA.filter((a) => s.only(statKey(a.item_id)))
    const p = pct(now), was = before.length >= 5 ? pct(before) : null
    const diff = p != null && was != null && now.length >= 5 ? Math.round((p - was) * 100) : null
    const rv = now.filter((a) => a.context === 'review').length
    return { ...s, n: now.length, rv, p, diff, note: diff != null ? why(now, before, diff, teacher) : null, wrong: teacher ? now.filter((a) => !a.correct) : [] }
  }).filter((t) => t.n > 0)
  return (
    <div className="rounded-3xl border border-line bg-card p-5" lang="uk">
      <div className="flex flex-wrap items-center justify-between gap-2">{bare ? <span /> : <div className="h-title text-xl">Точність</div>}{nav}</div>
      <p className="mt-1 text-xs text-muted">Частка правильних відповідей за розділами тесту{prev ? `, ▲▼ — проти week ${prev.n}` : ''}.</p>
      {tiles.length === 0 ? <p className="mt-2 text-sm text-muted">Цього тижня ще не було відповідей.</p> : (
        <ul className="mt-3 flex flex-col gap-1.5">
          {tiles.map((t) => <AccRow key={t.id + w.n} t={t} />)}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-muted">{teacher ? 'Натисніть на розділ — що змінилося і самі помилки (відкриваються з її відповіддю і ключем).' : 'Натисни на розділ — коротко, що змінилося.'}</p>
    </div>
  )
}

/** Both cards side by side (kept for older callers). */
export function MyWeekStats({ scoreOf }: { scoreOf?: (w: Week) => number } = {}) {
  return <div className="grid gap-3 md:grid-cols-2"><MyActivity scoreOf={scoreOf} /><MyAccuracy /></div>
}

/** One section: % and the change; a tap opens one short line on why (and, for the teacher, the mistakes themselves). */
function AccRow({ t }: { t: { label: string; n: number; rv: number; p: number | null; diff: number | null; note: string | null; wrong: ItemAttempt[] } }) {
  const [open, setOpen, box] = useSingleOpen(false)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const can = !!t.note || t.wrong.length > 0
  return (
    <li ref={box} className="rounded-2xl bg-grey-200/50 dark:bg-ink-800">
      <button onClick={() => can && setOpen(!open)} className="flex w-full items-baseline justify-between gap-2 px-3 py-2 text-left" aria-expanded={open}>
        <span className="text-sm font-black">{t.label}<span className="ml-1.5 text-[11px] font-semibold text-muted">{t.n} відп.{t.rv ? (t.rv === t.n ? ' · «Підтягнути»' : ` · ${t.rv} з «Підтягнути»`) : ''}</span>{can ? <span className="ml-1 text-xs text-muted">{open ? '▴' : '▾'}</span> : null}</span>
        <span className="tabular-nums"><b className="text-lg">{t.p == null ? '—' : `${Math.round(t.p * 100)}%`}</b>{t.diff != null && t.diff !== 0 && <span className={`ml-1.5 text-xs font-black ${t.diff > 0 ? 'text-[#6b7a2a] dark:text-matcha' : 'text-accent'}`}>{t.diff > 0 ? `▲ ${t.diff}` : `▼ ${-t.diff}`}</span>}</span>
      </button>
      {open && t.note && <p className="pop px-3 pb-2 text-xs text-muted">{t.note}</p>}
      {open && t.wrong.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-3 pb-3">
          {t.wrong.map((a) => { const m = mcqById(a.item_id); return <button key={a.id} onClick={() => setReview(a)} className="max-w-full truncate rounded-full bg-bg px-2.5 py-1 text-xs font-semibold" title="Її відповідь і ключ">{(m?.passage?.title || m?.audio?.title || m?.stem.replace(/\*\*/g, '').split('\n')[0] || a.item_id).slice(0, 40)}</button> })}
        </div>
      )}
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </li>
  )
}
