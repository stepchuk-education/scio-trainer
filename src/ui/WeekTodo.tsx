import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { rowState, type RowState, type SubRow, type TodoRow, useWeekTodo } from '../lib/todo'
import { daysBetween, fmtEn } from '../lib/dates'
import MoreWords from './MoreWords'

const Ring = ({ st, r = 0 }: { st: RowState; r?: number }) => {
  if (st === 'done') return <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-matcha text-xs font-black text-ink">✓</span>
  const C = 2 * Math.PI * 9
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" strokeWidth="3" className="stroke-grey-300 dark:stroke-ink-700" />
      {st === 'doing' && <circle cx="12" cy="12" r="9" fill="none" stroke="var(--color-orange)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${Math.max(2, r * C)} ${C}`} />}
    </svg>
  )
}
const TodayPill = () => <span className="shrink-0 rounded-full bg-orange px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink">today</span>
const minLabel = (m: number) => `≈ ${Math.max(2, Math.round(m))} min`

function Row({ r, attn }: { r: TodoRow; attn: boolean }) {
  const st = rowState(r)
  const [open, setOpen] = useState(false)
  const nav = useNavigate()
  const expandable = !!r.subs && r.subs.length > 1
  const sub = r.sub || (r.subs ? r.subs.map((x) => x.title.replace(/^[💡📘] /u, '')).slice(0, 2).join(' · ') + (r.subs.length > 2 ? ' …' : '') : '')
  return (
    <li className={`rounded-2xl border bg-card transition ${st === 'done' ? 'border-line opacity-70' : attn ? 'attn border-orange' : st === 'doing' ? 'border-orange/60' : 'border-line'}`}>
      <button onClick={() => (expandable ? setOpen(!open) : nav(r.to))} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Ring st={st} r={r.n ? r.done / r.n : 0} />
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-bold ${st === 'done' ? 'line-through decoration-2' : ''}`}>{r.title}</div>
          {sub && <div className="truncate text-xs font-semibold text-muted">{st === 'doing' ? `${r.done} of ${r.n} · ` : ''}{sub}</div>}
        </div>
        {attn && <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-accent"><span className="h-1.5 w-1.5 rounded-full bg-orange" />Start here</span>}
        {r.today && !attn && st !== 'done' && <TodayPill />}
        {r.today && st !== 'done' && <span className="hidden shrink-0 text-[11px] font-semibold text-muted sm:inline">{minLabel(r.min)}</span>}
        <span className="shrink-0 text-muted">{expandable ? (open ? '▴' : '▾') : '→'}</span>
      </button>
      {expandable && open && (
        <ul className="flex flex-col gap-1.5 px-4 pb-3 pl-12">
          {r.subs!.map((x) => <Sub key={x.key} x={x} />)}
        </ul>
      )}
    </li>
  )
}

const Sub = ({ x }: { x: SubRow }) => (
  <li>
    <Link to={x.to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-fg/40">
      <Ring st={x.state} r={0.5} />
      <span className={`min-w-0 flex-1 truncate text-sm font-semibold ${x.state === 'done' ? 'text-muted line-through' : ''}`}>{x.title}</span>
      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${x.state === 'done' ? 'border border-line' : 'bg-fg text-bg'}`}>{x.cta}</span>
    </Link>
  </li>
)

/** Today's main block: daily words + the week's to-do list. */
export default function WeekTodo() {
  const t = useWeekTodo()
  const [prog, setProg] = useState(false)
  if (!t.week) return null
  const w = t.week
  const rows = t.rows
  const doneN = rows.filter((r) => r.done >= r.n).length
  const attnKey = rows.find((r) => r.done < r.n)?.key
  const daysLeft = Math.max(0, daysBetween(t.today, w.end) + 1)
  const wd = t.words
  const chips = [w.wordBuilding.en.split(/ -/)[0], w.grammar.en.split(/[:;]/)[0], w.engSkill.en.split(':')[0], `GAP: ${w.gapSkill.en.split(/ · |,/)[0]}`]

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="h-title text-2xl">Every day<span className="text-orange">.</span></h2>
        <ul className="flex flex-col gap-2">
          <li className={`rounded-2xl border bg-card ${wd.done ? 'border-line' : 'border-orange/60'}`}>
            <Link to="/study?set=today" className="flex items-center gap-3 px-4 py-3">
              <Ring st={wd.done ? 'done' : wd.portion.done > 0 ? 'doing' : 'todo'} r={wd.portion.done / Math.max(1, wd.portion.allowance)} />
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-bold ${wd.done ? 'line-through decoration-2' : ''}`}>{wd.portion.allowance} words{wd.reviews ? ` + ${wd.reviews} to review` : ''}</div>
                <div className="truncate text-xs font-semibold text-muted">{wd.portion.done} of {wd.portion.allowance} new today · learned words come back by themselves</div>
              </div>
              {!wd.done && <TodayPill />}
              {!wd.done && <span className="hidden text-[11px] font-semibold text-muted sm:inline">≈ 8 min</span>}
              <span className="text-muted">→</span>
            </Link>
            {wd.done && <div className="px-4 pb-3 pl-12"><MoreWords sid={t.sid} day={t.today} canAddMore={wd.portion.canAddMore} /></div>}
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="h-title text-2xl">This week<span className="text-orange">.</span></h2>
          <span className="text-xs font-bold text-muted">{doneN} of {rows.length} done · {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left · {fmtEn(w.start)}–{fmtEn(w.end)}</span>
        </div>
        <div className="rounded-2xl bg-card px-4 py-2.5 text-sm">
          <button onClick={() => setProg(!prog)} className="flex w-full flex-wrap items-center gap-2 text-left">
            <span className="font-bold">Week {w.n}:</span>
            {chips.filter(Boolean).map((c) => <span key={c} className="rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold">{c}</span>)}
            <span className="ml-auto text-xs font-bold text-muted">Program {prog ? '▴' : '▾'}</span>
          </button>
          {prog && (
            <dl className="mt-3 grid gap-1.5 border-t border-line pt-3 text-xs">
              <div><b>Grammar:</b> {w.grammar.en}</div>
              <div><b>Word formation:</b> {w.wordBuilding.en}</div>
              <div><b>English:</b> {w.engSkill.en}</div>
              <div><b>GAP:</b> {w.gapSkill.en}</div>
              {w.checkpoint.link && <div><b>Test of the week:</b> {w.checkpoint.en}</div>}
            </dl>
          )}
        </div>
        <div className="flex h-2 gap-1" aria-hidden>
          {rows.map((r) => <span key={r.key} className={`flex-1 rounded-full ${r.done >= r.n ? 'bg-matcha' : r.today ? 'bg-orange' : 'bg-grey-200 dark:bg-ink-800'}`} />)}
        </div>
        <ul className="flex flex-col gap-2">
          {rows.map((r) => <Row key={r.key} r={r} attn={r.key === attnKey} />)}
        </ul>
        {w.checkpoint.link && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-matcha-100 p-3 text-sm font-semibold text-ink">
            <span>✦ Test of the week: {w.checkpoint.en}</span>
            {w.checkpoint.link.startsWith('http')
              ? <a href={w.checkpoint.link} target="_blank" rel="noreferrer" className="btn btn-dark !min-h-9 text-xs">Open test ↗</a>
              : <Link to={w.checkpoint.link} className="btn btn-dark !min-h-9 text-xs">Start →</Link>}
          </div>
        )}
      </section>
    </div>
  )
}

/** “Done ✓ — next:” after finishing a task: the next unfinished item of the week. */
export function NextUp({ exclude }: { exclude?: string }) {
  const t = useWeekTodo()
  const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''
  const next = t.rows.find((r) => r.done < r.n && r.to !== here && r.to !== exclude)
  if (!next) return <div className="rounded-2xl bg-matcha px-4 py-3 text-sm font-bold text-ink">✓ Done! The whole week is done — great job.</div>
  return (
    <Link to={next.to} className="flex items-center justify-between gap-3 rounded-2xl border border-orange px-4 py-3 text-left hover:bg-orange/10">
      <span className="min-w-0"><span className="block text-[11px] font-black uppercase tracking-wider text-accent">✓ Done · next</span><span className="block truncate text-sm font-bold">{next.title}</span></span>
      <span className="shrink-0 rounded-full bg-fg px-3 py-1 text-xs font-bold text-bg">Go →</span>
    </Link>
  )
}
