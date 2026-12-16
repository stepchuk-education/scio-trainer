import { useState, type ReactNode } from 'react'
import type { Week } from '../../lib/program'
import { useSingleOpen } from '../../ui/singleOpen'
import { Link } from 'react-router-dom'
import type { WeekScore } from '../../lib/weekScore'
import { ReadinessInfo } from '../../ui/Readiness'
import type { preparation } from '../../lib/readiness'
import { daysBetween, fmtUa, isoDay, TZ } from '../../lib/dates'
import { weekTitle } from '../../lib/program'
import type { Flag, FlagGo, Snapshot } from './snapshot'
import type { TestResult } from '../../lib/types'

const FLAG_CLS: Record<Flag['tone'], string> = {
  alert: 'bg-orange text-ink',
  warn: 'border border-orange',
  ok: 'bg-matcha text-ink',
}

export function Flags({ flags, max, onGo }: { flags: Flag[]; max?: number; onGo?: (g: FlagGo) => void }) {
  const list = max ? flags.slice(0, max) : flags
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((f) => onGo && f.go
        ? <button key={f.text} onClick={() => onGo(f.go!)} className={`rounded-full px-2.5 py-1 text-left text-xs font-bold transition hover:-translate-y-0.5 ${FLAG_CLS[f.tone]}`}>{f.text} →</button>
        : <span key={f.text} className={`rounded-full px-2.5 py-1 text-xs font-bold ${FLAG_CLS[f.tone]}`}>{f.text}</span>)}
      {max && flags.length > max && <span className="px-1 py-1 text-xs font-bold text-muted">+{flags.length - max}</span>}
    </div>
  )
}

/** This week of the program: how much of the plan is done. */
export function WeekProgress({ s, chips = false }: { s: Snapshot; chips?: boolean }) {
  const r = s.nowRow
  if (!s.week || !r) return <div className="text-sm text-muted">Програма ще не почалась або вже завершена.</div>
  const pct = Math.round(r.ratio * 100)
  const exp = Math.round(r.expected * 100)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-sm font-bold">{weekTitle(s.week, 'en')} · <span className="font-semibold opacity-60">{fmtUa(s.week.start)}–{fmtUa(s.week.end)}</span></div>
        <div className="shrink-0 text-right text-sm font-black tabular-nums">{r.done}/{r.target} <span className="block text-[10px] font-bold uppercase tracking-wider opacity-60">завдань тижня</span></div>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-grey-200 dark:bg-ink-800">
        <div className={`h-full rounded-full ${r.ratio >= r.expected - 0.1 ? 'bg-matcha' : 'bg-orange'}`} style={{ width: `${r.ratio > 0 ? Math.max(4, pct) : 0}%` }} />
        {r.expected < 1 && <div className="absolute -top-1 h-5 w-1 rounded bg-fg" style={{ left: `calc(${exp}% - 2px)` }} title="має бути на сьогодні" />}
      </div>
      <div className="mt-1 text-[11px] font-semibold opacity-60">▮ на сьогодні за планом ≈ {Math.round(r.expected * r.target)} завдань</div>
      {chips && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.items.map((i) => {
            const full = i.done >= i.target
            return <span key={i.key} className={`rounded-full px-2.5 py-1 text-xs font-bold ${full ? 'bg-matcha text-ink' : i.done > 0 ? 'border border-orange' : 'border border-line'}`}>{full ? '✓ ' : ''}{i.en} <span className="tabular-nums opacity-70">{isWw(i) && !full ? itemStatus(s, i).short : `${i.done}/${i.target}`}</span></span>
          })}
        </div>
      )}
      {chips && <MissedList s={s} />}
    </div>
  )
}

type PItem = Snapshot['missed'][number]
const isWw = (i: PItem) => i.key.endsWith('-workout')
/** How a plan item reads for the teacher. The word workout: not started / paused at step N / finished (only then numbers). */
export function itemStatus(s: Snapshot, i: PItem): { short: string; long?: string; words?: string[] } {
  if (isWw(i)) {
    const w = s.workoutOf(i.to)
    if (w.state === 'none') return { short: 'не розпочато' }
    if (w.state === 'started') return { short: 'розпочато', long: `розпочато · крок ${w.step} з ${w.steps} · ${lastSeen(w.at, s.today)}${w.minutes ? ` · ${w.minutes} хв` : ''}` }
    return { short: `засвоїла ${i.done}/${i.target}`, long: `завершено · засвоїла ${i.done} з ${i.target}`, words: w.notLearned }
  }
  const words = s.missedWords[i.key]
  if (words?.length) return { short: `${words.length} ${wordsShort(words.length)} не вивчено`, words }
  return { short: `${i.done}/${i.target}` }
}

/** Unfinished tasks of past weeks — each with what exactly is left (for words: the words themselves). */
export function MissedList({ s, dark }: { s: Snapshot; dark?: boolean }) {
  if (!s.missed.length) return null
  return (
    <div id="missed" className="scroll-mt-24 rounded-2xl">
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">Не завершено з минулих тижнів · {s.missed.length}</div>
      <ul className={`divide-y rounded-2xl border ${dark ? 'divide-bg/15 border-bg/20' : 'divide-line border-line'}`}>
        {s.missed.map((i) => {
          const st = itemStatus(s, i)
          return (
            <li key={i.key} className="px-3 py-2 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{i.en} <span className="font-semibold opacity-60">· W{i.week}</span></span>
                <span className="shrink-0 text-xs font-black">{st.long ?? st.short}</span>
              </div>
              {st.words?.length ? (
                <details className="text-xs opacity-80"><summary className="cursor-pointer">{isWw(i) ? 'ще не тримаються' : 'які слова'}</summary><div className="mt-1">{st.words.join(' · ')}</div></details>
              ) : null}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const pts = (r: TestResult) => Math.round((r.correct - r.wrong / 3) * 10) / 10
export const examName = (e: TestResult['exam']) => (e === 'en' ? 'English' : 'GAP')

/** Mock tests and real attempts, newest first. */
export function MockList({ results, max }: { results: TestResult[]; max?: number }) {
  const list = max ? results.slice(0, max) : results
  if (!list.length) return <p className="text-sm text-muted">Поки немає результатів пробних тестів.</p>
  return (
    <ul className="divide-y divide-line text-sm">
      {list.map((r) => {
        const total = r.correct + r.wrong + r.skipped
        return (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <div className="font-bold">{examName(r.exam)} · <span className="font-semibold text-muted">{r.kind === 'mock' ? 'пробний' : r.note.startsWith('baseline') ? 'діагностика' : 'реальний'} · {fmtUa(r.date)}</span></div>
              <div className="text-xs text-muted">✓ {r.correct} · ✗ {r.wrong} · пропуск {r.skipped}{r.percentile != null ? ` · перцентиль ${r.percentile}` : ''}</div>
            </div>
            <div className="shrink-0 text-right"><span className="h-display text-2xl tabular-nums">{Number.isFinite(r.score) && r.score ? Math.round(r.score * 10) / 10 : pts(r)}</span><span className="text-xs font-bold text-muted">/{total}</span></div>
          </li>
        )
      })}
    </ul>
  )
}

/** The whole course for the teacher: % done overall, one segment per week (click to look inside), and the chosen week's topics. */
export function CoursePath({ s, prep, missed = true, scoreOf }: { s: Snapshot; prep?: ReturnType<typeof preparation>; missed?: boolean; /** the week score of a week that has started */ scoreOf?: (w: Week) => number | null }) {
  const rows = s.plan.rows
  const nowN = s.nowRow?.w.n ?? rows.find((r) => r.expected > 0 && r.expected < 1)?.w.n ?? rows[0]?.w.n
  const [sel, setSel] = useState<number>(nowN)
  const target = rows.reduce((m, r) => m + r.target, 0)
  const done = rows.reduce((m, r) => m + r.done, 0)
  const course = target ? done / target : 0
  const pct = (x: number) => (x * 100 < 10 && x > 0 ? (Math.round(x * 1000) / 10).toString().replace('.', ',') : String(Math.round(x * 100)))
  const r = rows.find((x) => x.w.n === sel) ?? rows[0]
  if (!r) return null
  const isNow = r.w.n === nowN
  const future = r.expected === 0
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2">
          {prep ? <><span className="h-display text-2xl tabular-nums">{Math.round(prep.total * 100)}%</span><span className="text-sm font-bold opacity-70">готовність до тесту (весь курс)</span><ReadinessInfo p={prep} /><span className="text-sm font-semibold opacity-60">· програма: {done}/{target} завдань</span></>
            : <><span className="h-display text-4xl tabular-nums">{pct(course)}%</span><span className="text-sm font-bold opacity-70">курсу пройдено · {done}/{target} завдань</span></>}
        </div>
        <span className="text-xs font-semibold opacity-60">натисніть на тиждень, щоб подивитись</span>
      </div>
      <div className="mt-3 flex gap-1.5">
        {rows.map((x) => {
          const on = x.w.n === sel, now = x.w.n === nowN
          return (
            <button key={x.w.n} onClick={() => setSel(x.w.n)} className="min-w-0 flex-1 text-center" aria-pressed={on}>
              <div className={`relative h-4 overflow-hidden rounded-full bg-bg/15 ${on ? 'ring-2 ring-orange ring-offset-2 ring-offset-fg' : ''}`}>
                <div className={`h-full rounded-full ${x.expected === 1 && x.ratio < 0.6 ? 'bg-orange' : 'bg-matcha dark:bg-[#9aa53b]'}`} style={{ width: `${x.ratio > 0 ? Math.max(8, Math.round(x.ratio * 100)) : 0}%` }} />
              </div>
              <div className={`mt-1 text-[10px] font-bold ${now ? 'text-orange' : 'opacity-60'}`}>{now ? '● ' : ''}W{x.w.n}</div>
              {scoreOf && x.expected > 0 && <div className="text-[10px] font-black tabular-nums opacity-80" title="бали тижня">{scoreOf(x.w)}</div>}
            </button>
          )
        })}
      </div>
      <div className="mt-4 border-t border-bg/15 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <div className="text-sm font-bold">{weekTitle(r.w, 'en')} · <span className="font-semibold opacity-60">{fmtUa(r.w.start)}–{fmtUa(r.w.end)}{isNow ? ' · зараз' : future ? ' · ще не почався' : ''}</span></div>
          {/* the week's score is the one number; how much of the material is done shows in the bar above */}
          {scoreOf && !future && <div className="shrink-0 text-sm font-black tabular-nums">{scoreOf(r.w)}/100</div>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.items.map((i) => {
            const full = i.done >= i.target
            const missed = !full && r.expected === 1
            return <span key={i.key} className={`rounded-full px-2.5 py-1 text-xs font-bold ${full ? 'bg-matcha text-ink' : missed ? 'bg-orange text-ink' : i.done > 0 ? 'border border-orange' : 'border border-bg/25'}`}>{full ? '✓ ' : ''}{i.en} <span className="tabular-nums opacity-70">{isWw(i) && !full ? itemStatus(s, i).short : `${i.done}/${i.target}`}</span></span>
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold opacity-60">
          <span>✓ матча — зроблено</span><span>помаранчевий — тиждень минув, не зроблено</span><span>рамка — почато / ще попереду</span>
        </div>
        {missed && s.missed.length > 0 && <div className="mt-4"><MissedList s={s} dark /></div>}
      </div>
    </div>
  )
}

/* ─────────── quick look (teacher's list + top of the student page) ─────────── */

/** “сьогодні о 14:32” · “вчора о 19:05” · “3 дн. тому (8 груд.)” — Bratislava time. */
export function lastSeen(iso: string | null, today: string): string {
  if (!iso) return 'ще не займалася'
  const d = new Date(iso)
  const day = isoDay(d)
  const time = new Intl.DateTimeFormat('uk-UA', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(d)
  const n = daysBetween(day, today)
  if (n <= 0) return `сьогодні о ${time}`
  if (n === 1) return `вчора о ${time}`
  return `${n} дн. тому · ${fmtUa(day)}`
}

/** Two thin bars: week points and tasks — each with “should be by today”. */
export function PlanBars({ s, ws }: { s: Snapshot; ws: WeekScore | null }) {
  const r = s.nowRow
  const rows: Array<{ l: string; v: number; e: number; max: number }> = []
  if (ws) rows.push({ l: 'бали тижня', v: ws.total, e: ws.expected, max: 100 })
  if (r) rows.push({ l: 'завдань тижня', v: r.done, e: Math.round(r.expected * r.target), max: r.target })
  if (!rows.length) return null
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((x) => {
        const behind = x.e - x.v
        const tone = behind <= x.max * 0.1 ? 'bg-matcha' : behind <= x.max * 0.25 ? 'bg-grey-300' : 'bg-orange'
        return (
          <div key={x.l}>
            <div className="flex items-baseline justify-between gap-2 text-xs font-bold">
              <span><span className="text-base font-black tabular-nums">{x.v}</span> <span className="text-muted">/ {x.max} {x.l}</span></span>
              <span className="text-muted">мало б бути ≈ <b className="text-fg tabular-nums">{x.e}</b></span>
            </div>
            <div className="relative mt-1 h-2 rounded-full bg-grey-200 dark:bg-ink-800">
              <div className={`h-full rounded-full ${tone}`} style={{ width: `${x.v > 0 ? Math.max(3, (x.v / x.max) * 100) : 0}%` }} />
              {x.e > 0 && x.e < x.max && <div className="absolute -top-1 h-4 w-1 rounded bg-fg" style={{ left: `calc(${(x.e / x.max) * 100}% - 2px)` }} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

const wordsShort = (n: number) => (n === 1 ? 'слово' : n < 5 ? 'слова' : 'слів')
const typeLink = (key: string) => (key.startsWith('grammar:') ? `/train/grammar/${key.slice(8)}` : key === 'en_word_formation' ? '/train/wf' : `/train/drill/${key}`)

/** “З чим допомогти”: chips; a tap opens the detail right under them (one at a time).
    links — on the student page, every line leads to the exact task / topic. */
export function HelpFlags({ s, links = false }: { s: Snapshot; links?: boolean }) {
  const [open, setOpen, box] = useSingleOpen<string | null>(null)
  const f = s.flags.find((x) => x.id === open)
  return (
    <div ref={box}>
      <div className="flex flex-wrap gap-1.5">
        {s.flags.map((x) => {
          const can = x.id !== 'ok'
          const on = open === x.id
          return can
            ? <button key={x.id} onClick={() => setOpen(on ? null : x.id)} aria-expanded={on} className={`rounded-full px-2.5 py-1 text-left text-xs font-bold transition ${FLAG_CLS[x.tone]} ${on ? 'ring-2 ring-fg ring-offset-1 ring-offset-bg' : ''}`}>{x.text} {on ? '▴' : '▾'}</button>
            : <span key={x.id} className={`rounded-full px-2.5 py-1 text-xs font-bold ${FLAG_CLS[x.tone]}`}>{x.text}</span>
        })}
      </div>
      {f && <div className="pop mt-2 rounded-2xl border border-line p-3 text-sm"><FlagDetail id={f.id} s={s} links={links} /></div>}
    </div>
  )
}

function Go({ to, links, children }: { to: string; links: boolean; children: ReactNode }) {
  return links ? <Link to={to} className="font-bold underline decoration-orange decoration-2 underline-offset-2">{children}</Link> : <span className="font-bold">{children}</span>
}

function FlagDetail({ id, s, links }: { id: string; s: Snapshot; links: boolean }) {
  if (id === 'idle') return <p>Остання активність: <b>{lastSeen(s.last, s.today)}</b>. Цього тижня активних днів: <b>{s.activeDays} з {s.dayN}</b>.</p>
  if (id === 'behind') {
    const left = (s.nowRow?.items ?? []).filter((i) => i.done < i.target)
    return (
      <div>
        <p className="mb-1.5 text-xs text-muted">Цього тижня ще не зроблено:</p>
        <ul className="flex flex-col gap-1">{left.map((i) => <li key={i.key} className="flex justify-between gap-3"><Go to={i.to} links={links}>{i.en}</Go><span className="shrink-0 tabular-nums text-muted">{isWw(i) ? (itemStatus(s, i).long ?? itemStatus(s, i).short) : `${i.done}/${i.target}`}</span></li>)}</ul>
      </div>
    )
  }
  if (id === 'missed') return (
    <ul className="flex flex-col gap-1.5">
      {s.missed.map((i) => {
        const st = itemStatus(s, i)
        return (
          <li key={i.key}>
            <div className="flex justify-between gap-3"><span><span className="text-muted">W{i.week} · </span><Go to={i.to} links={links}>{i.en}</Go></span><span className="shrink-0 text-right text-xs font-bold text-accent">{st.long ?? st.short}</span></div>
            {st.words?.length ? (
              <details className="text-xs"><summary className="cursor-pointer text-muted">{isWw(i) ? 'ще не тримаються' : 'які слова'}</summary><div className="mt-1">{st.words.join(' · ')}</div></details>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
  if (id === 'notes') return <ul className="flex flex-col gap-1">{s.flagged.map((n) => <li key={n.id}>🚩 {n.t}</li>)}</ul>
  if (id === 'lost' || id === 'review') {
    const list = id === 'lost' ? s.theory.lost : s.theory.review
    return (
      <div>
        <p className="mb-1.5 text-xs text-muted">{id === 'lost' ? 'Позначила «не розумію»:' : 'Позначила «треба повторити»:'}</p>
        <ul className="flex flex-col gap-1">{list.map((t) => <li key={t.id}><span className="text-muted">W{t.week} · </span><Go to={t.to} links={links}>{t.title}</Go></li>)}</ul>
      </div>
    )
  }
  if (id.startsWith('weak:')) {
    const w = s.weak.find((x) => `weak:${x.key}` === id)
    if (!w) return null
    return <p>Найслабше цього тижня: <Go to={typeLink(w.key)} links={links}>{w.label}</Go> — правильно лише <b>{Math.round(w.acc * 100)}%</b> відповідей.</p>
  }
  if (id === 'growth') return (
    <div>
      <p className="mb-1.5 text-xs text-muted">«Підтягнути» (помилки) — завдання, де остання відповідь була з помилкою або пропуском. Учень бачить їх у Today → «Підтягнути» → Tasks; правильна відповідь прибирає завдання зі списку.</p>
      <ul className="flex flex-col gap-1">{s.growthBy.slice(0, 6).map((g) => <li key={g.key} className="flex justify-between gap-3"><Go to={typeLink(g.key)} links={links}>{g.label}</Go><span className="tabular-nums text-muted">{g.n}</span></li>)}</ul>
    </div>
  )
  if (id === 'pullup') {
    const ww = new Set(s.pull.workout.flatMap((x) => x.words.map((w) => w.id)))
    const notYet = new Set(s.pull.words.map((w) => w.id))
    return (
      <div>
        <p className="mb-1.5 text-xs text-muted">Слова, які ще не тримаються: «ще ні» / забуті на повторенні{ww.size ? ' і ті, що не пройшли воркаут' : ''}. Учень бачить їх у Today → «Підтягнути» → Words (картки й воркаут лише по них).</p>
        <div className="flex flex-wrap gap-1">{s.pullWords.slice(0, 60).map((w) => <span key={w.id} className="rounded-full bg-matcha/40 px-2 py-0.5 text-xs font-semibold" title={notYet.has(w.id) ? '«ще ні» / забуте' : 'не пройшло воркаут'}>{w.en}{ww.has(w.id) && !notYet.has(w.id) ? ' ·W' : ''}</span>)}{s.pullWords.length > 60 && <span className="text-xs text-muted">+{s.pullWords.length - 60}</span>}</div>
        {ww.size > 0 && <p className="mt-1.5 text-[11px] text-muted">·W — не вдалося у воркауті</p>}
      </div>
    )
  }
  return null
}
