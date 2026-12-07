import { useState, type ReactNode } from 'react'
import AddResult from './AddResult'
import { Link } from 'react-router-dom'
import { planStatus, readiness, timeline, type ProgressInput, type PlanItem } from '../lib/progress'
import { fmtEn } from '../lib/dates'
import { useMediaQuery } from '../lib/hooks'
import { weekTitle } from '../lib/program'
import { statKey } from '../lib/items'
import { typeById } from '../lib/taskTypes'

/* Today's dashboard: where we are in time, are we on plan, how ready for each test.
   Three compact cards; a click opens the details underneath (one at a time). */

type Panel = 'time' | 'plan' | 'ready'
const pctS = (x: number) => `${Math.round(x * 100)}%`

export default function ProgressPanel({ input, teacher = false, collapsible = false, extra }: { input: ProgressInput; teacher?: boolean; collapsible?: boolean; extra?: SummaryExtra }) {
  const [open, setOpen] = useState<Panel | null>(null)
  const [expanded, setExpanded] = useState(!collapsible)
  const [prev, setPrev] = useState(false)
  const tl = timeline(input.today, input.attempt1, input.attempt2)
  const plan = planStatus(input)
  const en = readiness(input, 'en')
  const gap = readiness(input, 'gap')
  const toggle = (p: Panel) => setOpen(open === p ? null : p)
  const L = (en: string, ua: string) => teacher ? ua : en

  const planTone = plan.status === 'behind' ? 'bg-orange text-ink' : plan.status === 'notStarted' ? 'bg-card border border-line' : 'bg-matcha text-ink'
  const planTitle = {
    notStarted: L('Starts soon', 'Ще не почалося'),
    ahead: L('Ahead of plan ↑', 'Випереджає план ↑'),
    on: L('On track ✓', 'За планом ✓'),
    behind: L(`Behind · ${plan.behindBy} tasks`, `Відставання · ${plan.behindBy} завд.`),
  }[plan.status]

  if (!expanded) {
    const status = { notStarted: 'starts soon', ahead: 'ahead of plan ↑', on: 'on track ✓', behind: <>a little behind — <span className="hand ml-1 inline-block -rotate-2 text-2xl leading-none text-orange">that’s ok</span></> }[plan.status]
    // the whole course: every task done moves it forward, it never goes back
    const courseTarget = plan.rows.reduce((m, r) => m + r.target, 0)
    const courseDone = plan.rows.reduce((m, r) => m + r.done, 0)
    const course = courseTarget ? courseDone / courseTarget : 0
    const coursePct = course * 100 < 10 ? (Math.round(course * 1000) / 10).toString().replace('.', ',') : String(Math.round(course * 100))
    const nowRow = plan.rows.find((r) => r.expected > 0 && r.expected < 1)
    return (
      <div role="button" tabIndex={0} onClick={() => setExpanded(true)} onKeyDown={(e) => { if (e.key === 'Enter') setExpanded(true) }} className="group w-full cursor-pointer rounded-3xl bg-fg p-5 text-left text-bg transition hover:-translate-y-0.5 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Your path to {fmtEn(input.attempt1)}</div>
            <div className="mt-1 flex items-baseline gap-2"><span className="h-display text-5xl tabular-nums">{coursePct}%</span><span className="text-sm font-bold opacity-80">of the course done{nowRow ? <> · this week <span className="text-orange">{Math.round(nowRow.ratio * 100)}%</span></> : null}</span></div>
          </div>
          <div className="text-right text-sm font-bold"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-orange" />{status}</div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {plan.rows.map((r) => {
            const now = r.expected > 0 && r.expected < 1
            return (
              <div key={r.w.n} className="flex-1">
                <div className={`relative h-4 overflow-hidden rounded-full bg-bg/15 ${now ? 'ring-2 ring-orange ring-offset-2 ring-offset-fg' : ''}`}>
                  <div className="h-full rounded-full bg-matcha transition-all dark:bg-[#9aa53b]" style={{ width: `${r.ratio > 0 ? Math.max(8, Math.round(r.ratio * 100)) : 0}%` }} />
                </div>
                <div className={`mt-1.5 text-center text-[10px] font-bold ${now ? 'text-orange' : 'opacity-60'}`}>{now ? '● W' : 'W'}{r.w.n}</div>
              </div>
            )
          })}
          <div className="w-6 shrink-0"><div className="grid h-4 place-items-center rounded-full bg-orange text-[9px] font-black text-ink">★</div><div className="mt-1.5 text-center text-[10px] font-bold opacity-60">exam</div></div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button onClick={(e) => { e.stopPropagation(); setPrev(true) }} className="rounded-full border border-bg/30 px-3 py-1 text-xs font-bold hover:bg-bg/10">Previous results</button>
          <span className="text-xs font-bold opacity-60 group-hover:opacity-100">details ↓</span>
        </div>
        {prev && <PreviousResults results={input.results} onClose={() => setPrev(false)} />}
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      {collapsible && <button onClick={() => { setExpanded(false); setOpen(null) }} className="self-end text-xs font-bold text-muted underline">hide details ↑</button>}
      <div className={`grid gap-3 ${collapsible ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {collapsible ? <AttemptsTile input={input} /> : <>
        {/* ── time ── */}
        <Tile active={open === 'time'} onClick={() => toggle('time')} cls="bg-fg text-bg">
          <div className="flex items-start justify-between gap-2">
            <Eyebrow>{L('Time', 'Час')}</Eyebrow>
            <span className="text-[11px] font-bold opacity-60">{tl.started ? L(`day ${tl.dayN} of ${tl.total}`, `день ${tl.dayN} з ${tl.total}`) : L(`starts ${fmtEn(tl.start)}`, `старт ${fmtEn(tl.start)}`)}</span>
          </div>
          <div className="mt-1 flex items-baseline gap-2"><span className="h-display text-5xl tabular-nums">{tl.daysLeft}</span><span className="text-sm font-bold">{L('days to the exam', 'днів до іспиту')}</span></div>
          <div className="text-xs font-semibold opacity-70">{fmtEn(input.attempt1)} · {L(`attempt 2 in ${tl.days2} days`, `спроба 2 через ${tl.days2} дн.`)}</div>
          <div className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
            {tl.weeks.map(({ w, state, days }) => {
              const fill = state === 'past' ? 1 : state === 'now' ? Math.min(1, (Math.max(0, daysBetweenSafe(w.start, input.today)) + 1) / days) : 0
              const r = plan.rows.find((x) => x.w.n === w.n)
              return (
                <div key={w.n} className="relative h-full bg-bg/20" style={{ flex: days }} title={`Week ${w.n}`}>
                  <div className={`h-full ${state === 'now' ? 'bg-orange' : r && r.ratio < 0.6 && state === 'past' ? 'bg-orange-700' : 'bg-bg/70'}`} style={{ width: `${fill * 100}%` }} />
                </div>
              )
            })}
            <div className="grid w-5 place-items-center rounded-r-full bg-orange text-[9px] font-black text-ink">★</div>
          </div>
          <div className="mt-1 flex gap-0.5 text-[10px] font-bold opacity-60">
            {tl.weeks.map(({ w, days, state }) => <div key={w.n} style={{ flex: days }} className={`text-center ${state === 'now' ? 'text-orange opacity-100' : ''}`}>{w.n}</div>)}
            <div className="w-5" />
          </div>
        </Tile>

        </>}
        {/* ── plan ── */}
        <Tile active={open === 'plan'} onClick={() => toggle('plan')} cls={planTone}>
          <Eyebrow>{L('Are we on plan?', 'Чи за планом?')}</Eyebrow>
          <div className="h-title mt-1 text-2xl">{planTitle}</div>
          <div className="mt-3">
            <div className="relative h-3 rounded-full bg-ink/15">
              <div className="h-full rounded-full bg-ink" style={{ width: pctS(plan.actual) }} />
              {plan.status !== 'notStarted' && <div className="absolute -top-1 h-5 w-1 rounded bg-ink" style={{ left: `calc(${pctS(plan.expected)} - 2px)` }} title="expected by today" />}
            </div>
            <div className="mt-1.5 flex justify-between text-xs font-bold">
              <span>{L('done', 'зроблено')} {plan.done}/{plan.target}</span>
              <span className="opacity-70">▮ {L('expected by today', 'має бути на сьогодні')}</span>
            </div>
          </div>
          {plan.missed.length > 0 && <div className="mt-2 text-xs font-bold">⚠ {L(`${plan.missed.length} unfinished from past weeks`, `${plan.missed.length} незавершених з минулих тижнів`)}</div>}
        </Tile>

        {/* ── readiness (teacher only for now) ── */}
        {!collapsible && <>
        <Tile active={open === 'ready'} onClick={() => toggle('ready')} cls="bg-card border border-line">
          <Eyebrow>{L('Readiness · est. score today', 'Готовність · оцінка бала')}</Eyebrow>
          <div className="mt-2 flex flex-col gap-3">
            <ReadyBar label="English" r={en} />
            <ReadyBar label="GAP" r={gap} />
          </div>
          <div className="mt-2 text-[11px] font-semibold text-muted">▮ {L('starting point · your first test', 'старт · перший тест')}</div>
        </Tile>
        </>}
      </div>

      {collapsible && <Summary input={input} extra={extra} plan={plan} />}

      {open === 'time' && <Details onClose={() => setOpen(null)} title={L('The calendar', 'Календар')}>
        <ul className="divide-y divide-line">
          {tl.weeks.map(({ w, state }) => {
            const r = plan.rows.find((x) => x.w.n === w.n)
            return (
              <li key={w.n} className={`grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 py-2 text-sm ${state === 'future' ? 'opacity-60' : ''}`}>
                <span className={`rounded-full px-2 py-0.5 text-center text-xs font-black ${state === 'now' ? 'bg-orange text-ink' : state === 'past' ? 'bg-fg text-bg' : 'border border-line'}`}>W{w.n}</span>
                <div className="min-w-0">
                  <div className="font-bold">{fmtEn(w.start)}–{fmtEn(w.end)} · {weekTitle(w, 'en')}</div>
                  <div className="truncate text-xs text-muted">✦ {teacher ? w.checkpoint.ua : w.checkpoint.en}</div>
                </div>
                {r && state !== 'future' ? <span className="text-xs font-bold tabular-nums">{pctS(r.ratio)}</span> : <span />}
              </li>
            )
          })}
          <li className="flex items-center justify-between py-2 text-sm font-black"><span>★ {L('Exam · attempt 1', 'Іспит · спроба 1')}</span><span>{fmtEn(input.attempt1)}</span></li>
          <li className="flex items-center justify-between py-2 text-sm font-bold text-muted"><span>{L('Attempt 2', 'Спроба 2')}</span><span>{fmtEn(input.attempt2)}</span></li>
        </ul>
      </Details>}

      {open === 'plan' && <Details onClose={() => setOpen(null)} title={L('Plan by week', 'План за тижнями')}>
        {plan.missed.length > 0 && (
          <div className="mb-4">
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-accent">{L('Unfinished from past weeks', 'Не завершено з минулих тижнів')}</div>
            <div className="flex flex-wrap gap-1.5">{plan.missed.map((i) => <ItemChip key={i.key} i={i} teacher={teacher} warn />)}</div>
          </div>
        )}
        <div className="flex flex-col gap-3">
          {plan.rows.filter((r) => r.expected > 0).map((r) => (
            <div key={r.w.n} className="rounded-2xl border border-line p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="font-bold">Week {r.w.n} <span className="text-xs font-semibold text-muted">{fmtEn(r.w.start)}–{fmtEn(r.w.end)}</span></div>
                <span className="text-sm font-black tabular-nums">{r.done}/{r.target}</span>
              </div>
              <div className="relative mt-2 h-2 rounded-full bg-grey-200 dark:bg-ink-800">
                <div className={`h-full rounded-full ${r.ratio >= r.expected - 0.1 ? 'bg-matcha' : 'bg-orange'}`} style={{ width: pctS(r.ratio) }} />
                {r.expected < 1 && <div className="absolute -top-1 h-4 w-0.5 bg-fg" style={{ left: pctS(r.expected) }} />}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">{r.items.map((i) => <ItemChip key={i.key} i={i} teacher={teacher} />)}</div>
            </div>
          ))}
          {plan.status === 'notStarted' && <p className="text-sm text-muted">{L('The plan starts on', 'План стартує')} {fmtEn(tl.start)}.</p>}
        </div>
      </Details>}

      {open === 'ready' && <Details onClose={() => setOpen(null)} title={L('Readiness · estimated score', 'Готовність · оцінка бала')}>
        <ReadinessDetails en={en} gap={gap} input={input} teacher={teacher} />
      </Details>}
    </section>
  )
}

/* ───────── student view: the two attempts, and a short summary instead of numbers ───────── */

function AttemptsTile({ input }: { input: ProgressInput }) {
  const d1 = Math.max(0, daysBetweenSafe(input.today, input.attempt1))
  const d2 = Math.max(0, daysBetweenSafe(input.today, input.attempt2))
  return (
    <div className="flex flex-col rounded-3xl bg-fg p-5 text-bg">
      <Eyebrow>Two attempts</Eyebrow>
      <div className="mt-2 grid grid-cols-2 gap-3">
        <div><div className="h-display text-4xl tabular-nums">{d1}</div><div className="text-xs font-bold">days to attempt 1 · {fmtEn(input.attempt1)}</div></div>
        <div><div className="h-display text-4xl tabular-nums opacity-70">{d2}</div><div className="text-xs font-bold opacity-70">days to attempt 2 · {fmtEn(input.attempt2)}</div></div>
      </div>
      <div className="mt-3 text-xs font-semibold opacity-80">The better result counts <span lang="uk">· зараховується кращий із двох. Перша спроба — ще й тренування для другої.</span></div>
    </div>
  )
}

export interface SummaryExtra { logs: Array<{ day: string; action: string }>; games: Array<{ day: string }>; customCount: number }

function Summary({ input, extra, plan }: { input: ProgressInput; extra?: SummaryExtra; plan: ReturnType<typeof planStatus> }) {
  const weekAgo = new Date(Date.parse(input.today) - 6 * 86_400_000).toISOString().slice(0, 10)
  const recent = input.attempts.filter((a) => a.day >= weekAgo)
  const by = new Map<string, { c: number; w: number }>()
  for (const a of recent) { if (a.skipped) continue; const k = statKey(a.item_id); const r = by.get(k) ?? { c: 0, w: 0 }; if (a.correct) r.c++; else r.w++; by.set(k, r) }
  const acc = [...by.entries()].filter(([, r]) => r.c + r.w >= 4).map(([k, r]) => ({ k, p: r.c / (r.c + r.w) })).sort((x, y) => y.p - x.p)
  const name = (k: string) => (k.startsWith('grammar:') ? 'граматика' : typeById(k)?.ua ?? k)
  const good: string[] = [], work: string[] = []
  const best = acc[0], worst = acc[acc.length - 1]
  if (best && best.p >= 0.7) good.push(`Найкраще вдається: ${name(best.k)} (${Math.round(best.p * 100)}%).`)
  if (worst && worst !== best && worst.p < 0.5) work.push(`Найслабше поки: ${name(worst.k)} (${Math.round(worst.p * 100)}%). Повтори ці завдання в Library → Growth points.`)
  if (extra) {
    const fresh = extra.logs.filter((l) => l.day >= weekAgo).length
    if (fresh >= 25) good.push(`Слова йдуть добре: ${fresh} карток за тиждень.`)
    else work.push(`Словам поки мало уваги: ${fresh} карток за тиждень. 5 нових на день — це ≈ 8 хвилин.`)
    if (extra.customCount === 0) work.push('Своїх слів ще немає. Натисни на незнайоме слово в тексті чи поясненні — і воно потрапить у твої картки.')
    if (!extra.games.some((g) => g.day >= weekAgo)) work.push('Цього тижня ще не було ігор. Play — швидкий спосіб закріпити слова.')
  }
  const grammarDone = recent.filter((a) => statKey(a.item_id).startsWith('grammar:')).length
  if (grammarDone >= 8) good.push(`Граматика: ${grammarDone} вправ за тиждень — супер.`)
  const theoryLeft = plan.rows.find((r) => r.expected > 0 && r.expected < 1)?.items.find((i) => i.key.endsWith('-theory'))
  if (theoryLeft && theoryLeft.done < theoryLeft.target) work.push(`Теорія тижня: ${theoryLeft.done}/${theoryLeft.target} з позначкою «Got it». Почни з неї — так вправи підуть легше.`)
  if (!good.length && !work.length) return null
  return (
    <div className="rounded-3xl border border-line bg-card p-5" lang="uk">
      <Eyebrow>Your week in short</Eyebrow>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div>
          <div className="mb-1 text-xs font-black uppercase tracking-wider text-[#5d6b16] dark:text-matcha">Going well</div>
          {good.length ? <ul className="flex flex-col gap-1.5 text-sm">{good.map((t) => <li key={t} className="flex gap-2"><span className="shrink-0 font-black text-[#5d6b16] dark:text-matcha">✓</span><span>{t}</span></li>)}</ul> : <p className="text-sm text-muted">Попереду — головне почати 🙂</p>}
        </div>
        <div>
          <div className="mb-1 text-xs font-black uppercase tracking-wider text-accent">Worth more attention</div>
          {work.length ? <ul className="flex flex-col gap-1.5 text-sm">{work.map((t) => <li key={t} className="flex gap-2"><span className="mt-[0.45em] h-2 w-2 shrink-0 rounded-full bg-orange" /><span>{t}</span></li>)}</ul> : <p className="text-sm text-muted">Усе рівно — так тримати.</p>}
        </div>
      </div>
    </div>
  )
}

function daysBetweenSafe(a: string, b: string) { return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) }

function Tile({ children, active, onClick, cls }: { children: ReactNode; active: boolean; onClick: () => void; cls: string }) {
  return (
    <button onClick={onClick} className={`flex flex-col rounded-3xl p-5 text-left transition hover:-translate-y-0.5 ${cls} ${active ? 'ring-2 ring-orange ring-offset-2 ring-offset-bg' : ''}`} aria-expanded={active}>
      {children}
    </button>
  )
}

const Eyebrow = ({ children }: { children: ReactNode }) => <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">{children}</div>

function ReadyBar({ label, r }: { label: string; r: ReturnType<typeof readiness> }) {
  const d = Math.round((r.estimate - r.start) * 100)
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-black">{label}</span>
        <span className="text-sm font-black tabular-nums">{pctS(r.estimate)} {d !== 0 && <span className={`text-xs ${d > 0 ? 'text-[#5b6b12] dark:text-matcha' : 'text-accent'}`}>{d > 0 ? '+' : ''}{d}</span>}</span>
      </div>
      <div className="relative mt-1 h-3 rounded-full bg-grey-200 dark:bg-ink-800">
        <div className="h-full rounded-full bg-orange" style={{ width: pctS(Math.min(1, r.estimate)) }} />
        <div className="absolute -top-1 h-5 w-1 rounded bg-fg" style={{ left: `calc(${pctS(r.start)} - 2px)` }} title={`start ${pctS(r.start)}`} />
        {r.last && <div className="absolute -top-1 h-5 w-1 rounded bg-matcha" style={{ left: `calc(${pctS(Math.min(1, r.last.pct))} - 2px)` }} title={`last test ${pctS(r.last.pct)}`} />}
      </div>
    </div>
  )
}

function Details({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="pop rounded-3xl border border-line bg-card p-5">
      <div className="mb-3 flex items-center justify-between"><div className="h-title text-xl">{title}</div><button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full border border-line" aria-label="Close">✕</button></div>
      {children}
    </div>
  )
}

function ItemChip({ i, teacher, warn }: { i: PlanItem; teacher: boolean; warn?: boolean }) {
  const full = i.done >= i.target
  const cls = full ? 'bg-matcha text-ink' : warn ? 'bg-orange text-ink' : i.done > 0 ? 'border border-orange' : 'border border-line'
  const body = <>{full ? '✓ ' : ''}{teacher ? `${i.en}` : i.en} <span className="tabular-nums opacity-70">{i.done}/{i.target}</span>{warn && <span className="opacity-70"> · W{i.week}</span>}</>
  return teacher ? <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{body}</span> : <Link to={i.to} className={`rounded-full px-2.5 py-1 text-xs font-bold ${cls}`}>{body}</Link>
}

/* ───────── Readiness details: start → today → exam, then the weakest types ───────── */

type R = ReturnType<typeof readiness>

function ReadinessDetails({ en, gap, input, teacher }: { en: R; gap: R; input: ProgressInput; teacher: boolean }) {
  const [all, setAll] = useState(false)
  const L = (a: string, b: string) => (teacher ? b : a)
  const series = [
    { r: en, name: 'English', color: 'var(--color-orange)' },
    { r: gap, name: 'GAP', color: 'var(--fg)' },
  ]
  // x: from the earliest diagnostic to the exam; y: score %
  const x0 = Math.min(Date.parse(en.startDate), Date.parse(gap.startDate))
  const x1 = Date.parse(input.attempt1)
  const tNow = Math.min(Date.parse(input.today), x1)
  const top = Math.max(40, Math.ceil((Math.max(en.estimate, gap.estimate, en.last?.pct ?? 0, gap.last?.pct ?? 0) * 100 + 10) / 10) * 10)
  const wide = useMediaQuery('(min-width: 768px)')
  const W = wide ? 640 : 340, H = wide ? 220 : 200, padL = 34, padR = wide ? 92 : 84, padT = 16, padB = 28
  const X = (t: number) => padL + ((t - x0) / (x1 - x0)) * (W - padL - padR)
  const Y = (p: number) => padT + (1 - Math.min(1, Math.max(0, p * 100 / top))) * (H - padT - padB)
  const fmt = (t: number) => fmtEn(new Date(t).toISOString().slice(0, 10))
  const weakest = (r: R) => [...r.types].sort((a, b) => a.est - b.est).slice(0, 3)
  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm font-semibold" lang="uk">
        {L('Your SCIO score if the test were today.', 'Бал SCIO, якби тест був сьогодні.')} <span className="text-muted">{L('Starting point = your first test', 'Старт = перший тест')} ({fmtEn(en.startDate)} English, {fmtEn(gap.startDate)} GAP). {L('Practice moves the line up.', 'Тренування піднімають лінію.')}</span>
      </p>

      <div className="flex flex-wrap gap-4 text-xs font-bold">
        {series.map((s) => <span key={s.name} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.name}</span>)}
        <span className="inline-flex items-center gap-1.5 text-muted"><span className="h-2.5 w-2.5 rounded-full border-2 border-current" />{L('first test', 'перший тест')}</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Readiness from the first test to today">
        {[0, top / 2, top].map((g) => (
          <g key={g}>
            <line x1={padL} x2={W - padR} y1={Y(g / 100)} y2={Y(g / 100)} stroke="currentColor" strokeOpacity="0.12" />
            <text x={padL - 6} y={Y(g / 100) + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.5">{g}%</text>
          </g>
        ))}
        {/* today + exam markers */}
        <line x1={X(tNow)} x2={X(tNow)} y1={padT} y2={H - padB} stroke="var(--color-orange)" strokeDasharray="3 4" strokeWidth="1.5" />
        <text x={X(tNow)} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">{L('today', 'сьогодні')}</text>
        <line x1={X(x1)} x2={X(x1)} y1={padT} y2={H - padB} stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
        <text x={X(x1)} y={H - 8} textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">★ {fmt(x1)}</text>
        <text x={X(x0)} y={H - 8} textAnchor="start" fontSize="11" fill="currentColor" fillOpacity="0.6">{fmt(x0)}</text>
        {series.map((s) => {
          const pts: Array<[number, number, string]> = [[Date.parse(s.r.startDate), s.r.start, L('first test', 'перший тест')]]
          if (s.r.last && Date.parse(s.r.last.date) < tNow) pts.push([Date.parse(s.r.last.date), s.r.last.pct, s.r.last.kind === 'mock' ? L('mock test', 'пробний тест') : L('test', 'тест')])
          pts.push([tNow, s.r.estimate, L('today (estimate)', 'сьогодні (оцінка)')])
          const d = pts.map(([t, p], k) => `${k ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(p).toFixed(1)}`).join(' ')
          const [lt, lp] = pts[pts.length - 1]
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              {pts.map(([t, p, label], k) => (
                <circle key={k} cx={X(t)} cy={Y(p)} r={k === 0 ? 5 : 6} fill={k === 0 ? 'var(--bg)' : s.color} stroke={s.color} strokeWidth="2.5">
                  <title>{`${s.name} · ${label} · ${fmt(t)}: ${pctS(p)}`}</title>
                </circle>
              ))}
              <text x={X(lt) + 10} y={Y(lp) + 4} fontSize="12" fontWeight="800" fill="currentColor">{s.name} {pctS(lp)}</text>
            </g>
          )
        })}
      </svg>

      <div className="grid gap-4 md:grid-cols-2">
        {series.map(({ r, name }) => (
          <div key={name} className="rounded-2xl border border-line p-3">
            <div className="flex items-baseline justify-between"><span className="font-black">{name}</span><span className="text-sm font-bold tabular-nums">{pctS(r.start)} → {pctS(r.estimate)}</span></div>
            <div className="mt-2 text-[11px] font-bold uppercase tracking-wider text-muted">{L('Weakest · train these first', 'Найслабше · тренувати першим')}</div>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              {(all ? [...r.types].sort((a, b) => a.est - b.est) : weakest(r)).map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{t.en}</span>
                  <span className="shrink-0 text-xs font-bold tabular-nums">{pctS(Math.max(0, t.est))}{t.n ? '' : <span className="ml-1 font-semibold text-muted">· {L('not practised yet', 'ще не тренувала')}</span>}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <button className="self-start text-sm font-bold underline" onClick={() => setAll(!all)}>{all ? L('Show less', 'Менше') : L('All task types', 'Усі типи завдань')}</button>
    </div>
  )
}

/** The student's earlier test results, as they were — no estimate, no “starting point”. */
function PreviousResults({ results, onClose }: { results: ProgressInput['results']; onClose: () => void }) {
  // only this student's own results (Sasha's diagnostics are stored as her results, not built in)
  const rows = [
    ...results.map((r) => ({ id: r.id, exam: r.exam, date: r.date, c: r.correct, w: r.wrong, s: r.skipped, score: r.score, note: r.note.startsWith('baseline') ? 'diagnostic' : r.kind === 'mock' ? 'mock test' : 'test' })),
  ].sort((a, b) => a.date.localeCompare(b.date))
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 text-fg backdrop-blur-md md:items-center" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <div className="pop w-full max-w-lg overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between bg-fg px-5 py-3 text-bg"><div className="h-title text-xl">Previous results</div><button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-bg/15">✕</button></div>
        <div className="px-5 py-4">
          {rows.length === 0 && <p className="py-4 text-sm font-semibold text-muted" lang="uk">Поки немає результатів. Вони з’являться після першого пробного тесту або коли викладач внесе попередні.</p>}
          {rows.length > 0 && <table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="py-2">Date</th><th>Test</th><th>✓</th><th>✗</th><th>skip</th><th className="text-right">score</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => <tr key={r.id}><td className="py-2">{fmtEn(r.date)}</td><td className="font-bold">{r.exam === 'en' ? 'English' : 'GAP'} <span className="text-xs font-semibold text-muted">· {r.note}</span></td><td>{r.c}</td><td>{r.w}</td><td>{r.s}</td><td className="text-right font-black tabular-nums">{(Math.round(r.score * 10) / 10).toString().replace('.', ',')}<span className="text-xs font-semibold text-muted"> / {r.exam === 'en' ? 60 : 54}</span></td></tr>)}
            </tbody>
          </table>}
          <p className="mt-3 text-xs text-muted" lang="uk">Score — бал за правилами SCIO: +1 за правильну, −⅓ за неправильну, 0 за пропуск (у 53–60 штрафу немає). Пробні в застосунку додаються самі; результат офіційного тесту у PDF внеси вручну.</p>
          <div className="mt-3"><AddResult /></div>
        </div>
      </div>
    </div>
  )
}
