import { useRef, useState, type ReactNode } from 'react'
import { useSingleOpen } from './singleOpen'
import { weekTests, weekTestDone } from '../lib/mock'
import { Link, useNavigate } from 'react-router-dom'
import { rowState, type RowState, type SubRow, type TodoRow, useWeekTodo } from '../lib/todo'
import { getWeeks, type Week } from '../lib/program'
import { daysBetween, fmtEn } from '../lib/dates'
import MoreWords from './MoreWords'
import { usePacks } from '../lib/hooks'
import { useSession } from '../app/session'
import { useAttempts, useGames, useLocalResults, useSettings } from '../lib/hooks'
import { daysSinceGame } from '../lib/summary'
import { NORM } from '../lib/norms'
import { readNotes, writeNotes, type Note } from '../lib/notes'
import { usePullUp } from '../lib/pullUp'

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

export function Row({ r, attn }: { r: TodoRow; attn: boolean }) {
  const st = rowState(r)
  const [open, setOpen, box] = useSingleOpen(false)
  const nav = useNavigate()
  const expandable = !!r.subs && r.subs.length > 1
  const tasks = r.subs?.filter((x) => !x.secret) ?? []
  const secrets = r.subs?.filter((x) => x.secret) ?? []
  const base = r.sub || tasks.map((x) => (x.tag ? `${x.tag}: ` : '') + x.title).slice(0, 2).join(' · ') + (tasks.length > 2 ? ' …' : '')
  const sub = base + (secrets.length ? ` · 💡 ${secrets.filter((x) => x.state === 'done').length}/${secrets.length}` : '')
  return (
    <li ref={box} className={`rounded-2xl border bg-card transition ${st === 'done' ? 'border-line opacity-70' : r.star ? 'border-2 border-orange bg-orange/10' : attn ? 'attn border-orange' : st === 'doing' ? 'border-orange/60' : 'border-line'}`}>
      <button onClick={() => (expandable ? setOpen(!open) : r.to && nav(r.to))} disabled={!expandable && !r.to} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Ring st={st} r={r.n ? r.done / r.n : 0} />
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-bold ${st === 'done' ? 'line-through decoration-2' : ''}`}>{r.title}</div>
          {sub && <div className="truncate text-xs font-semibold text-muted">{st === 'doing' ? `${r.done} of ${r.n} · ` : ''}{sub}</div>}
        </div>
        {attn && <span className="hand flex shrink-0 -rotate-2 items-center gap-1.5 text-xl leading-none text-accent"><span className="h-1.5 w-1.5 rounded-full bg-orange" />start here</span>}
        {r.today && !attn && st !== 'done' && <TodayPill />}
        {st !== 'done' && r.min > 0 && <span className="shrink-0 text-[11px] font-semibold text-muted">{minLabel(r.min)}</span>}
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
    <Link to={x.to} className={`flex items-center gap-3 rounded-xl border px-3 py-2 hover:border-fg/40 ${x.secret ? 'border-dashed border-line bg-bg/40' : 'border-line'}`}>
      <Ring st={x.state} r={0.5} />
      {x.tag && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${x.tag === 'long' ? 'bg-fg text-bg' : x.tag.includes('підтягнути') ? 'bg-matcha text-ink' : 'border border-line'}`}>{x.tag}</span>}
      <span className={`min-w-0 flex-1 truncate text-sm ${x.secret ? 'font-bold' : 'font-semibold'} ${x.state === 'done' ? 'text-muted line-through' : ''}`}>{x.title}</span>
      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${x.state === 'done' ? 'border border-line' : 'bg-fg text-bg'}`}>{x.cta}</span>
    </Link>
  </li>
)

/** Today's main block: a narrow to-do list on the left; the week's program and her own notes on the right. */
export default function WeekTodo({ aside, growth = 0 }: { aside?: ReactNode; growth?: number }) {
  const t = useWeekTodo()
  const pu = usePullUp(t.sid)
  const games = useGames(t.sid)
  if (!t.week) return null
  const w = t.week
  const rows = t.rows
  const doneN = rows.filter((r) => r.done >= r.n).length
  const attnKey = rows.find((r) => r.done < r.n)?.key
  const daysLeft = Math.max(0, daysBetween(t.today, w.end) + 1)
  const wd = t.words
  // games fix words and rules in memory: after 2 days without them the row lights up
  const noGames = daysSinceGame(games, t.today)

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      {/* ── to-do list ── */}
      <section id="todo" className="flex scroll-mt-6 flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="h-title text-2xl">To-do list<span className="text-orange">.</span></h2>
          <span className="text-xs font-bold text-muted">Week {w.n} · {doneN} of {rows.length} done · {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left</span>
        </div>

        <div className="text-[11px] font-black uppercase tracking-wider text-muted">Every day</div>
        <ul className="flex flex-col gap-2">
          <li className={`rounded-2xl border bg-card ${wd.done ? 'border-line opacity-70' : 'attn border-orange'}`}>
            <Link to="/study?set=today" className="flex items-center gap-3 px-4 py-3">
              <Ring st={wd.done ? 'done' : wd.portion.done > 0 ? 'doing' : 'todo'} r={wd.portion.done / Math.max(1, wd.portion.allowance)} />
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-bold ${wd.done ? 'line-through decoration-2' : ''}`}>{wd.portion.allowance} words{wd.reviews ? ` + ${wd.reviews} to review` : ''}</div>
                <div className="truncate text-xs font-semibold text-muted">сьогодні {wd.portion.done} з {wd.portion.allowance} · вивчені слова повертаються самі</div>
              </div>
              {!wd.done && <TodayPill />}
              {!wd.done && <span className="shrink-0 text-[11px] font-semibold text-muted">≈ {NORM.wordsDaily} min</span>}
              <span className="text-muted">→</span>
            </Link>
            {wd.done && <div className="px-4 pb-3 pl-12"><MoreWords sid={t.sid} day={t.today} canAddMore={wd.portion.canAddMore} /></div>}
          </li>
          {growth > 0 && (
            <li className="attn rounded-2xl border border-orange bg-card">
              <Link to="/train/review" className="flex items-center gap-3 px-4 py-3">
                <Ring st="todo" r={0} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">Growth points · {growth} to fix</div>
                  <div className="truncate text-xs font-semibold text-muted" lang="uk">завдання, де була помилка або пропуск — правильна відповідь прибирає їх зі списку</div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-muted">≈ {Math.max(5, Math.min(30, Math.round(growth * 1.5)))} min</span>
                <span className="text-muted">→</span>
              </Link>
            </li>
          )}
          {(t.gamesLeft > 0 || noGames >= 2) && (
            <li className={`rounded-2xl border bg-card ${noGames >= 2 ? 'attn border-orange' : 'border-line'}`}>
              <Link to="/play" className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center text-lg">▶</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">Games · {NORM.gamesDaily} min a day{noGames >= 2 ? ` · ${noGames === Infinity ? 'no games yet' : `${noGames} days without games`}` : ''}</div>
                  <div className="truncate text-xs font-semibold text-muted" lang="uk">{t.gamesLeft < NORM.gamesDaily ? `сьогодні лишилось ≈ ${t.gamesLeft} хв · ` : ''}кожна гра — ще одне коло тих самих слів</div>
                </div>
                <span className="shrink-0 text-[11px] font-semibold text-muted">≈ {t.gamesLeft || NORM.gamesDaily} min</span>
                <span className="text-muted">→</span>
              </Link>
            </li>
          )}
        </ul>

        {t.missed.length > 0 && (<>
          <div className="mt-2 text-[11px] font-black uppercase tracking-wider text-muted">From past weeks</div>
          <ul className="flex flex-col gap-2">
            <Row attn={false} r={{
              key: 'missed', title: `Unfinished from past weeks · ${t.missed.length}`, sub: 'надолуж, коли буде час — без стресу', n: t.missed.reduce((m, i) => m + i.target, 0), done: t.missed.reduce((m, i) => m + i.done, 0),
              to: t.missed[0].to, min: Math.round(t.missed.reduce((m, i) => m + (i.target - i.done), 0) * 1),
              subs: t.missed.map((i) => {
                // say plainly what is not done: words not learned yet → the workout fixes them
                const words = i.key.endsWith('-words'), wo = i.key.endsWith('-workout')
                const title = words ? `W${i.week} · ${i.target - i.done} ${i.target - i.done === 1 ? 'word' : 'words'} not opened yet (pack ${i.en.replace(/\D/g, '')})`
                  : wo ? `W${i.week} · Words workout · ${i.done}/${i.target}` : i.key.includes('-mock-') ? `W${i.week} · ${i.en}` : `W${i.week} · ${i.en} · ${i.done}/${i.target}`
                return { key: i.key, title, state: i.done > 0 ? 'doing' : 'todo', to: i.to, cta: words ? 'Learn' : i.done > 0 ? 'Continue' : 'Start' }
              }),
            }} />
          </ul>
        </>)}
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[11px] font-black uppercase tracking-wider text-muted">This week · {fmtEn(w.start)}–{fmtEn(w.end)}</span>
        </div>
        <div className="flex h-2 gap-1" aria-hidden>
          {rows.map((r) => <span key={r.key} className={`flex-1 rounded-full ${r.done >= r.n ? 'bg-matcha' : r.today ? 'bg-orange' : 'bg-grey-200 dark:bg-ink-800'}`} />)}
        </div>
        <ul className="flex flex-col gap-2">
          {rows.map((r) => <Row key={r.key} r={r} attn={r.key === attnKey} />)}
        </ul>
        {pu.total > 0 && (
          <Link to="/pullup" className="flex items-center gap-3 rounded-2xl border border-dashed border-matcha bg-matcha/25 px-4 py-3" lang="uk">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-matcha text-sm font-black text-ink">↑</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">Підтягнути · {pu.total}</span>
              <span className="block text-xs text-muted">{[(() => { const n = new Set([...pu.words, ...pu.workout.flatMap((x) => x.words)].map((x) => x.id)).size; return n ? `${n} ${n === 1 ? 'слово' : n < 5 ? 'слова' : 'слів'}` : '' })(), pu.theory.length ? `теорія ${pu.theory.length}` : ''].filter(Boolean).join(' · ')} — не борг, а шлях до 100%</span>
            </span>
            <span className="text-muted">→</span>
          </Link>
        )}
        {w.checkpoint.link && !weekTests(w.n).length && <TestOfWeek w={w} sid={t.sid} />}
        {t.optional.length > 0 && (
          <div className="rounded-2xl border border-dashed border-line p-3 text-sm" lang="uk">
            <div className="text-[11px] font-black uppercase tracking-wider text-muted">Опційно · офіційні тести SCIO (PDF)</div>
            <p className="mt-1 text-xs text-muted">{w.n >= 9 ? `Пробних у застосунку пройдено: ${t.mocks.done} з ${t.mocks.total}. Поки повторюєш — ще кілька справжніх тестів:` : 'Рекомендовано, якщо є час: справжній тест SCIO з офіційним аудіо, таймером і бланком. Застосунок перевірить відповіді сам; на бали тижня не впливає.'}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {t.optional.map((x) => x.done
                ? <span key={x.id} className="rounded-full bg-matcha px-3 py-1 text-xs font-bold text-ink">✓ {x.title}</span>
                : <Link key={x.id} to={x.to} className="rounded-full border border-line px-3 py-1 text-xs font-bold hover:border-fg">{x.title} →</Link>)}
            </div>
          </div>
        )}
      </section>

      {/* ── right column: program + my notes ── */}
      <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
        <ProgramCard current={w} />
        <MyNotes />
        {aside}
      </aside>
    </div>
  )
}

/** The week's program; ‹ › to look back at past weeks or ahead at the next ones (view only). */
function ProgramCard({ current }: { current: Week }) {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const packs = usePacks(profile!.id)
  const weeks = getWeeks(settings.attempt2).filter((x) => x.phase === 1 && x.n >= 1 && x.n <= 9)
  const [n, setN] = useState(current.n)
  const [open, setOpen, box] = useSingleOpen(false)
  const w = weeks.find((x) => x.n === n) ?? current
  const i = weeks.findIndex((x) => x.n === w.n)
  const tag = w.n === current.n ? 'this week' : w.n < current.n ? 'past week' : 'coming up'
  const go = (d: number) => { const x = weeks[i + d]; if (x) { setN(x.n); setOpen(true) } }
  return (
    <div ref={box} className="rounded-3xl bg-fg p-5 text-bg">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">Week {w.n} · {fmtEn(w.start)}–{fmtEn(w.end)} · <span className={w.n === current.n ? 'text-orange opacity-100' : ''}>{tag}</span></div>
        <div className="flex gap-1">
          <button onClick={() => go(-1)} disabled={i <= 0} aria-label="Previous week" title="Previous week" className="grid h-8 w-8 place-items-center rounded-full border border-bg/30 text-sm font-black disabled:opacity-30">‹</button>
          <button onClick={() => go(1)} disabled={i >= weeks.length - 1} aria-label="Next week" title="Next week" className="grid h-8 w-8 place-items-center rounded-full border border-bg/30 text-sm font-black disabled:opacity-30">›</button>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(!open)} className="inline-flex items-center gap-2 rounded-full bg-orange px-4 py-2 text-sm font-black text-ink">Program {open ? '▴' : '▾'}</button>
        {w.n !== current.n && <button onClick={() => { setN(current.n) }} className="text-xs font-bold underline opacity-70">back to this week</button>}
      </div>
      {open ? (
        <dl className="mt-4 flex flex-col gap-3 text-sm">
          {(() => { const pk = packs.find((p) => p.pack === w.homework.pack); return pk ? <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">Words</dt><dd className="font-semibold">{pk.title}</dd></div> : null })()}
          <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">Use of English · Grammar</dt><dd className="font-semibold">{w.grammar.ua}</dd></div>
          <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">Use of English · Word formation</dt><dd className="font-semibold">{w.wordBuilding.ua}</dd></div>
          <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">English skill</dt><dd className="font-semibold">{w.engSkill.ua}</dd></div>
          <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">GAP skill</dt><dd className="font-semibold">{w.gapSkill.ua}</dd></div>
          {(w.checkpoint.link || w.n > 1) && <div><dt className="text-[11px] font-bold uppercase tracking-wider opacity-60">Test of the week</dt><dd className="font-semibold">{w.checkpoint.ua}</dd></div>}
          {w.n < current.n && <Link to="/train" className="self-start text-xs font-bold underline">Review these topics in Library →</Link>}
        </dl>
      ) : <p className="mt-3 text-sm font-semibold opacity-70" lang="uk">Що вивчаємо цього тижня — відкрий програму. ‹ › — минулі й наступні тижні.</p>}
    </div>
  )
}

/** Her own to-do notes: “ask the teacher…”, “re-read…”. Flag = priority (goes to the top, orange);
 *  drag the ⋮⋮ handle to reorder (mouse or finger). Sync between devices; the teacher sees them. */
function MyNotes() {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const saved = readNotes(settings)
  const [text, setText] = useState('')
  const [drag, setDrag] = useState<{ id: string; order: Note[] } | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  // flagged first, then the rest; done ones sink to the bottom of their group
  const ordered = (ns: Note[]) => [...ns.filter((n) => n.p && !n.d), ...ns.filter((n) => !n.p && !n.d), ...ns.filter((n) => n.d)]
  const notes = drag ? drag.order : ordered(saved)
  const save = (n: Note[]) => void writeNotes(settings, ordered(n))

  const onMove = (e: React.PointerEvent) => {
    if (!drag || !listRef.current) return
    const items = [...listRef.current.querySelectorAll<HTMLElement>('[data-note]')]
    const from = drag.order.findIndex((n) => n.id === drag.id)
    let to = items.findIndex((el) => { const r = el.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 })
    if (to < 0) to = items.length - 1
    if (to === from) return
    const next = [...drag.order]
    const [m] = next.splice(from, 1)
    next.splice(to, 0, m)
    setDrag({ id: drag.id, order: next })
  }
  const onUp = () => {
    if (!drag) return
    // dropped among flagged notes -> flagged; dropped below them -> not flagged (done notes keep their flag)
    const order = drag.order
    const i = order.findIndex((n) => n.id === drag.id)
    const me = order[i]
    const below = order[i + 1]
    const above = order[i - 1]
    const p = me.d ? me.p : !!((below && below.p && !below.d) || (above && above.p && !above.d && (!below || below.p)))
    setDrag(null)
    void writeNotes(settings, order.map((n) => (n.id === me.id ? { ...n, p } : n)))
  }

  return (
    <div className="rounded-3xl bg-matcha p-5 text-ink">
      <div className="h-title text-xl">My notes<span className="text-orange">.</span></div>
      <p className="text-xs font-semibold opacity-70" lang="uk">Свої пункти: запитати вчителя, перечитати, повторити. 🚩 — важливе, піднімається нагору; ⋮⋮ — перетягни, щоб змінити порядок. Викладач теж їх бачить.</p>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (!v) return; save([...saved, { id: crypto.randomUUID(), t: v, d: false }]); setText('') }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Ask about since vs for" className="min-w-0 flex-1 rounded-full border border-ink/20 bg-white/60 px-3 py-1.5 text-sm text-ink placeholder:text-ink/50" />
        <button className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white">+ Add</button>
      </form>
      {notes.length > 0 && (
        <ul ref={listRef} className="mt-3 flex flex-col gap-1.5" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {notes.map((n) => (
            <li key={n.id} data-note={n.id}
              className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition-colors ${n.p && !n.d ? 'bg-orange text-ink' : 'bg-white/40'} ${drag?.id === n.id ? 'shadow-lg ring-2 ring-ink/40' : ''}`}>
              <span onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setDrag({ id: n.id, order: notes }) }}
                className="cursor-grab touch-none select-none px-0.5 text-base font-black leading-none opacity-40 active:cursor-grabbing" aria-label="Drag to reorder" title="Drag to reorder">⋮⋮</span>
              <button onClick={() => save(saved.map((x) => x.id === n.id ? { ...x, d: !x.d } : x))} aria-label={n.d ? 'Undo' : 'Done'}
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-ink text-[10px] font-black ${n.d ? 'bg-ink text-matcha' : ''}`}>{n.d ? '✓' : ''}</button>
              <span className={`min-w-0 flex-1 font-semibold ${n.d ? 'line-through opacity-50' : ''}`}>{n.t}</span>
              {!n.d && <button onClick={() => save(saved.map((x) => x.id === n.id ? { ...x, p: !x.p } : x))} aria-label={n.p ? 'Remove priority' : 'Mark as priority'} title={n.p ? 'Remove priority' : 'Priority'}
                className={`text-sm leading-none ${n.p ? '' : 'opacity-30 grayscale hover:opacity-70'}`}>🚩</button>}
              <button onClick={() => save(saved.filter((x) => x.id !== n.id))} aria-label="Delete" className="text-xs font-bold opacity-50 hover:opacity-100">✕</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** “Done ✓ — next:” after finishing a task: the next unfinished item of the week. */
export function NextUp({ exclude }: { exclude?: string }) {
  const t = useWeekTodo()
  const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''
  const next = t.rows.find((r) => r.done < r.n && r.to !== here && r.to !== exclude)
  if (!next) return <div className="rounded-2xl bg-matcha px-4 py-3 text-sm font-bold text-ink">✓ Done! Увесь тиждень зроблено — чудова робота.</div>
  return (
    <Link to={next.to} className="flex items-center justify-between gap-3 rounded-2xl border border-orange px-4 py-3 text-left hover:bg-orange/10">
      <span className="min-w-0"><span className="block text-[11px] font-black uppercase tracking-wider text-accent">✓ Done · next</span><span className="block truncate text-sm font-bold">{next.title}</span></span>
      <span className="shrink-0 rounded-full bg-fg px-3 py-1 text-xs font-bold text-bg">Go →</span>
    </Link>
  )
}

/** The week's test(s): start each one; a test is ticked off once its result is saved. */
function TestOfWeek({ w, sid }: { w: Week; sid: string }) {
  const results = useLocalResults(sid)
  const attempts = useAttempts(sid) ?? []
  const tests = weekTests(w.n)
  const done = tests.map((x) => weekTestDone(x, results, attempts))
  const all = tests.length > 0 && done.every(Boolean)
  return (
    <div className={`flex flex-col gap-2 rounded-2xl p-3 text-sm font-semibold text-ink ${all ? 'bg-matcha' : 'bg-matcha-100'}`}>
      <span className={all ? 'line-through decoration-2' : ''}>✦ Test of the week: {w.checkpoint.ua}</span>
      {tests.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {tests.map((x, k) => {
            const to = x.kind === 'app' ? `/train/mock/${x.set.exam}` : `/train/pdf/${x.test.id}`
            const label = x.kind === 'app' ? `${x.set.exam === 'en' ? 'English' : 'GAP'} · in the app` : `${x.test.exam === 'en' ? 'English' : 'GAP'} · PDF`
            return done[k]
              ? <span key={to} className="rounded-full bg-ink/10 px-3 py-1.5 text-xs font-black">✓ {label} · done</span>
              : <Link key={to} to={to} className="btn btn-dark !min-h-9 text-xs">{label} →</Link>
          })}
        </div>
      ) : <Link to={w.checkpoint.link!} className="btn btn-dark !min-h-9 self-start text-xs">Open →</Link>}
    </div>
  )
}
