import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { planStatus, readiness, timeline, type ProgressInput, type PlanItem } from '../lib/progress'
import { fmtEn } from '../lib/dates'
import { weekTitle } from '../lib/program'

/* Today's dashboard: where we are in time, are we on plan, how ready for each test.
   Three compact cards; a click opens the details underneath (one at a time). */

type Panel = 'time' | 'plan' | 'ready'
const pctS = (x: number) => `${Math.round(x * 100)}%`

export default function ProgressPanel({ input, teacher = false }: { input: ProgressInput; teacher?: boolean }) {
  const [open, setOpen] = useState<Panel | null>(null)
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

  return (
    <section className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-3">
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

        {/* ── readiness ── */}
        <Tile active={open === 'ready'} onClick={() => toggle('ready')} cls="bg-card border border-line">
          <Eyebrow>{L('Readiness · est. score today', 'Готовність · оцінка бала')}</Eyebrow>
          <div className="mt-2 flex flex-col gap-3">
            <ReadyBar label="English" r={en} />
            <ReadyBar label="GAP" r={gap} />
          </div>
          <div className="mt-2 text-[11px] font-semibold text-muted">▮ {L('start', 'старт')} {fmtEn(gap.startDate)} · {L('tap for details', 'деталі — клік')}</div>
        </Tile>
      </div>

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
                <div className="font-bold">{L('Week', 'Тиждень')} {r.w.n} <span className="text-xs font-semibold text-muted">{fmtEn(r.w.start)}–{fmtEn(r.w.end)}</span></div>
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

      {open === 'ready' && <Details onClose={() => setOpen(null)} title={L('Readiness by task type', 'Готовність за типами завдань')}>
        <p className="mb-4 text-sm text-muted" lang="uk">
          Оцінка бала за правилами Scio (+1 / −⅓ / 0), якби тест був сьогодні. Старт — діагностика {fmtEn(en.startDate)} (English) і {fmtEn(gap.startDate)} (GAP); далі оцінка зсувається за останніми {20} відповідями кожного типу.
          Тип без тренувань лишається на стартовому рівні.
        </p>
        <div className="grid gap-6 md:grid-cols-2">
          {[en, gap].map((r) => (
            <div key={r.exam}>
              <div className="flex items-baseline justify-between">
                <div className="h-title text-xl">{r.exam === 'en' ? 'English' : 'GAP'}</div>
                <div className="text-sm font-bold">{pctS(r.estimate)} <span className="text-muted">· {L('start', 'старт')} {pctS(r.start)}</span>{r.last && <span className="text-muted"> · {r.last.kind === 'mock' ? L('mock', 'пробний') : L('test', 'тест')} {fmtEn(r.last.date)}: {pctS(r.last.pct)}</span>}</div>
              </div>
              <ul className="mt-2 flex flex-col gap-1.5">
                {[...r.types].sort((a, b) => a.est - b.est).map((t) => (
                  <li key={t.id} className="grid grid-cols-[minmax(0,9rem)_1fr_4.5rem] items-center gap-2 text-xs">
                    <span className="truncate font-bold" title={t.ua}>{t.en} <span className="font-semibold text-muted">×{t.weight}</span></span>
                    <span className="relative h-2.5 rounded-full bg-grey-200 dark:bg-ink-800">
                      <span className={`absolute inset-y-0 left-0 rounded-full ${t.est < 0.3 ? 'bg-orange' : t.est < 0.6 ? 'bg-orange/50' : 'bg-matcha'}`} style={{ width: pctS(Math.max(0.02, Math.max(0, t.est))) }} />
                      <span className="absolute -top-0.5 h-3.5 w-0.5 bg-fg/60" style={{ left: pctS(Math.max(0, t.prior)) }} title="start" />
                    </span>
                    <span className="text-right font-bold tabular-nums">{pctS(Math.max(0, t.est))}<span className="block whitespace-nowrap text-[10px] font-semibold text-muted">{t.n ? `${t.n} ${L('ans.', 'відп.')}` : L('no practice', 'не тренувала')}</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Details>}
    </section>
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
