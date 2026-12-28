import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useSingleOpen } from './singleOpen'
import { startKey } from '../lib/teacherPlan'
import { useAttempts } from '../lib/hooks'
import { Link, useNavigate } from 'react-router-dom'
import { rowState, type RowState, type SubRow, type TodoRow, useWeekTodo } from '../lib/todo'
import { getWeeks, type Week } from '../lib/program'
import { daysBetween, fmtEn } from '../lib/dates'
import MoreWords from './MoreWords'
import { usePacks } from '../lib/hooks'
import { useSession } from '../app/session'
import { useGames, useSettings } from '../lib/hooks'
import { daysSinceGame } from '../lib/summary'
import { NORM } from '../lib/norms'
import { readNotes, writeNotes, type Note } from '../lib/notes'
import { usePullUp, pullUpBlocks } from '../lib/pullUp'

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

/** attn: the “start here” task (orange frame + handwritten label, no pulse); pulse: must-do now (words of today, games, past weeks) */
export function Row({ r, attn, pulse = false }: { r: TodoRow; attn: boolean; pulse?: boolean }) {
  const st = rowState(r)
  const [open, setOpen, box] = useSingleOpen(false)
  const nav = useNavigate()
  const expandable = !!r.subs && r.subs.length > 1
  const tasks = r.subs?.filter((x) => !x.secret) ?? []
  const secrets = r.subs?.filter((x) => x.secret) ?? []
  const base = r.sub || tasks.map((x) => (x.tag ? `${x.tag}: ` : '') + x.title).slice(0, 2).join(' · ') + (tasks.length > 2 ? ' …' : '')
  const sub = base + (secrets.length ? ` · 💡 ${secrets.filter((x) => x.state === 'done').length}/${secrets.length}` : '')
  return (
    <li ref={box} className={`rounded-2xl border bg-card transition ${st === 'done' ? 'border-line opacity-70' : r.star ? 'border-2 border-orange bg-orange/10' : pulse ? 'border-orange' : attn ? 'border-2 border-orange' : st === 'doing' ? 'border-orange/60' : 'border-line'}${pulse && st !== 'done' ? ' attn' : ''}`}>
      <button onClick={() => (expandable ? setOpen(!open) : r.to && nav(r.to))} disabled={!expandable && !r.to} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <Ring st={st} r={r.n ? r.done / r.n : 0} />
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-bold ${st === 'done' ? 'line-through decoration-2' : ''}`}>{r.title}</div>
          {attn && <span className="hand mt-0.5 flex -rotate-1 items-center gap-1.5 text-lg leading-none text-accent sm:hidden"><span className="h-1.5 w-1.5 rounded-full bg-orange" />start here</span>}
          {sub && <div className="truncate text-xs font-semibold text-muted">{st === 'doing' ? `${r.done} of ${r.n} · ` : ''}{sub}</div>}
          {r.teacher === 'down' && st !== 'done' && <div className="mt-0.5 text-xs font-bold text-muted" lang="uk">👩‍🏫 пізніше — разом з викладачем</div>}
        </div>
        {/* on a phone the handwritten “start here” sits under the title (beside it, the title had no room) */}
        {attn && <span className="hand hidden shrink-0 -rotate-2 items-center gap-1.5 text-xl leading-none text-accent sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-orange" />start here</span>}
        {r.today && !attn && st !== 'done' && <TodayPill />}
        {st !== 'done' && r.min > 0 && <span className="shrink-0 text-[11px] font-semibold text-muted">{minLabel(r.min)}</span>}
        <span className="shrink-0 text-muted">{expandable ? (open ? '▴' : '▾') : '→'}</span>
      </button>
      {expandable && open && (
        <ul className="flex flex-col gap-1.5 px-3 pb-3 sm:px-4 sm:pl-12">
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
/** onPlan: her status is “on plan” (lib/status) — then, with nothing urgent, “Підтягнути” is what pulses */
export default function WeekTodo({ aside, onPlan = false }: { aside?: ReactNode; onPlan?: boolean }) {
  const t = useWeekTodo()
  const pu = usePullUp(t.sid)
  // “Підтягнути” in short blocks (a few minutes each), not one big hour — the page lists them
  const blocks = pullUpBlocks(pu, useAttempts(t.sid) ?? [], t.isOpen)
  const missedMocks = t.missed.filter((i) => i.key.includes('-mock-'))
  const missedPdf = t.missed.filter((i) => i.key.includes('-pdf-'))
  const restMissed = t.missed.filter((i) => !i.key.includes('-mock-') && !i.key.includes('-pdf-'))
  const games = useGames(t.sid)
  // browsing weeks: W1…W8 above the list (and a tap on a week of the path card opens it here)
  const [viewN, setViewN] = useState<number | null>(null)
  useEffect(() => {
    const h = (e: Event) => { const n = (e as CustomEvent<number>).detail; setViewN(n); document.getElementById('todo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
    window.addEventListener('scio:week', h)
    return () => window.removeEventListener('scio:week', h)
  }, [])
  if (!t.week) return null
  /* exactly one block pulses — the most urgent: unfinished from past weeks → today's words →
     (on plan) “Підтягнути” → otherwise the “start here” task */
  const pulseAt: 'missed' | 'words' | 'pullup' | 'start' = t.missed.length ? 'missed' : !t.words.done ? 'words' : onPlan && blocks.length ? 'pullup' : 'start'
  const w = t.week
  const rows = t.rows
  const doneN = rows.filter((r) => r.done >= r.n).length
  const attnKey = startKey(rows) // the teacher can move it (lib/teacherPlan)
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
          <li className={`rounded-2xl border bg-card ${wd.done ? 'border-line opacity-70' : `border-orange ${pulseAt === 'words' ? 'attn' : ''}`}`}>
            <Link to="/study?set=today" className="flex items-center gap-3 px-4 py-3">
              <Ring st={wd.done ? 'done' : wd.portion.done > 0 ? 'doing' : 'todo'} r={wd.portion.done / Math.max(1, wd.portion.allowance)} />
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-bold ${wd.done ? 'line-through decoration-2' : ''}`}>{wd.portion.allowance} words{wd.reviews ? ` + ${wd.reviews} to review` : ''}{wd.maths ? ` + ${wd.maths} GAP maths` : ''}</div>
                <div className="truncate text-xs font-semibold text-muted">сьогодні {wd.portion.done} з {wd.portion.allowance} · вивчені слова повертаються самі</div>
              </div>
              {!wd.done && <TodayPill />}
              {!wd.done && <span className="shrink-0 text-[11px] font-semibold text-muted">≈ {NORM.wordsDaily} min</span>}
              <span className="text-muted">→</span>
            </Link>
            {wd.done && <div className="px-4 pb-3 pl-12"><MoreWords sid={t.sid} day={t.today} canAddMore={wd.portion.canAddMore} /></div>}
          </li>
          {blocks.length > 0 && (
            <li className={`rounded-2xl border border-matcha bg-matcha/20 ${pulseAt === 'pullup' ? 'attn' : ''}`}>
              <Link to="/pullup" className="flex items-center gap-3 px-4 py-3" lang="uk">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-matcha text-sm font-black text-ink">↑</span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold">Підтягнути · {blocks.length} {blocks.length === 1 ? 'блок' : blocks.length < 5 ? 'блоки' : 'блоків'}</div>
                  <div className="truncate text-xs font-semibold text-muted">{[(() => { const n = new Set([...pu.words, ...pu.workout.flatMap((x) => x.words)].map((x) => x.id)).size; return n ? `${n} ${n === 1 ? 'слово' : n < 5 ? 'слова' : 'слів'}` : '' })(), pu.tasks.total ? `${pu.tasks.total} завд. з помилкою` : '', pu.theory.length ? `теорія ${pu.theory.length}` : ''].filter(Boolean).join(' · ')} — по одному блоку, ≈ {Math.min(...blocks.map((b) => b.min))}–{Math.max(...blocks.map((b) => b.min))} хв кожен</div>
                </div>
                <span className="text-muted">→</span>
              </Link>
            </li>
          )}
          {/* games: always here — done (✓) once today's 15 minutes are played */}
          {(
            <li className={`rounded-2xl border bg-card ${t.gamesLeft > 0 ? 'border-orange/60' : 'border-line opacity-70'}`}>
              <Link to="/play" className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center text-lg">▶</span>
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-bold ${t.gamesLeft ? '' : 'line-through decoration-2'}`}>Games · {NORM.gamesDaily} min a day{noGames >= 2 ? ` · ${noGames === Infinity ? 'no games yet' : `${noGames} days without games`}` : ''}</div>
                  <div className="truncate text-xs font-semibold text-muted" lang="uk">{t.gamesLeft === 0 ? `сьогодні ${t.gamesPlayed} хв ✓ — норма є` : `сьогодні ${t.gamesPlayed} з ${NORM.gamesDaily} хв · `}{t.gamesLeft ? 'кожна гра — ще одне коло тих самих слів' : ''}</div>
                </div>
                {t.gamesLeft > 0 && <span className="shrink-0 text-[11px] font-semibold text-muted">≈ {t.gamesLeft} min</span>}
                <span className="text-muted">→</span>
              </Link>
            </li>
          )}
        </ul>

        {t.missed.length > 0 && (<>
          <div className="mt-2 text-[11px] font-black uppercase tracking-wider text-muted">From past weeks</div>
          <ul className="flex flex-col gap-2">
            {/* a missed in-app mock test: its own row, it must not get lost in the list */}
            {missedMocks.map((i, k) => (
              <Row key={i.key} attn={false} pulse={pulseAt === 'missed' && k === 0} r={{ key: i.key, star: true, title: `★ ${i.key.includes('-gap-') ? 'GAP' : 'English'} mock test`, sub: `з Week ${i.week} · обов’язковий · знайди ${i.key.includes('-gap-') ? 80 : 60} хв без перерви`, n: 1, done: 0, to: i.to, min: i.key.includes('-gap-') ? 80 : 60 }} />
            ))}
            {/* a missed official SCIO test (PDF): also its own row — getting to know the real test is a must */}
            {missedPdf.map((i, k) => (
              <Row key={i.key} attn={false} pulse={pulseAt === 'missed' && !missedMocks.length && k === 0} r={{ key: i.key, title: `📄 ${i.en.replace('Official SCIO test · ', '')}`, sub: `з Week ${i.week} · офіційний тест SCIO · обов’язково ознайомитися`, n: 1, done: 0, to: i.to, min: 35 }} />
            ))}
            {restMissed.length > 0 && <Row attn={false} pulse={pulseAt === 'missed' && !missedMocks.length && !missedPdf.length} r={{
              key: 'missed', title: `Unfinished from past weeks · ${restMissed.length}`, sub: 'надолуж, коли буде час — без стресу', n: restMissed.reduce((m, i) => m + i.target, 0), done: restMissed.reduce((m, i) => m + i.done, 0),
              to: restMissed[0].to, min: Math.round(restMissed.reduce((m, i) => m + (i.target - i.done), 0) * 1),
              subs: restMissed.map((i) => {
                // say plainly what is not done: words not learned yet → the workout fixes them
                const words = i.key.endsWith('-words'), wo = i.key.endsWith('-workout')
                const title = words ? `W${i.week} · ${i.target - i.done} ${i.target - i.done === 1 ? 'word' : 'words'} not opened yet (pack ${i.en.replace(/\D/g, '')})`
                  : wo ? `W${i.week} · Words workout · ${i.done}/${i.target}` : i.key.includes('-mock-') ? `W${i.week} · ${i.en}` : `W${i.week} · ${i.en} · ${i.done}/${i.target}`
                return { key: i.key, title, state: i.done > 0 ? 'doing' : 'todo', to: i.to, cta: words ? 'Learn' : i.done > 0 ? 'Continue' : 'Start' }
              }),
            }} />}
          </ul>
        </>)}
        <WeekChips t={t} cur={w.n} view={viewN ?? w.n} set={(n) => setViewN(n === w.n ? null : n)} />
        {viewN != null && viewN !== w.n ? <OtherWeek t={t} n={viewN} back={() => setViewN(null)} /> : <>
        <div className="mt-1 flex items-center justify-between gap-3">
          <span className="text-[11px] font-black uppercase tracking-wider text-muted">This week · {fmtEn(w.start)}–{fmtEn(w.end)}</span>
        </div>
        <div className="flex h-2 gap-1" aria-hidden>
          {rows.map((r) => <span key={r.key} className={`flex-1 rounded-full ${r.done >= r.n ? 'bg-matcha' : r.today ? 'bg-orange' : 'bg-grey-200 dark:bg-ink-800'}`} />)}
        </div>
        <ul className="flex flex-col gap-2">
          {rows.map((r) => <Row key={r.key} r={r} attn={r.key === attnKey} pulse={pulseAt === 'start' && r.key === attnKey} />)}
        </ul>
        </>}
        {w.n >= 9 && <p className="text-xs text-muted" lang="uk">Пробних у застосунку пройдено: {t.mocks.done} з {t.mocks.total}.</p>}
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
  // the teacher's notes are shown apart, on top: she can tick them (read / done), not change or delete them
  const fromT = saved.filter((n) => n.from === 't').sort((a, b) => Number(a.d) - Number(b.d))
  const notes = (drag ? drag.order : ordered(saved)).filter((n) => n.from !== 't')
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
    void writeNotes(settings, [...saved.filter((n) => n.from === 't'), ...order.map((n) => (n.id === me.id ? { ...n, p } : n))]) // the teacher's notes stay
  }

  return (
    <div className="rounded-3xl bg-matcha p-5 text-ink">
      <div className="h-title text-xl">My notes<span className="text-orange">.</span></div>
      <p className="text-xs font-semibold opacity-70" lang="uk">Свої пункти: запитати викладача, перечитати, повторити. 🚩 — важливе, піднімається нагору; ⋮⋮ — перетягни, щоб змінити порядок. Викладач теж їх бачить.</p>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = text.trim(); if (!v) return; save([...saved, { id: crypto.randomUUID(), t: v, d: false }]); setText('') }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Ask about since vs for" className="min-w-0 flex-1 rounded-full border border-ink/20 bg-white/60 px-3 py-1.5 text-sm text-ink placeholder:text-ink/50" />
        <button className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white">+ Add</button>
      </form>
      {fromT.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {fromT.map((n) => (
            <li key={n.id} className={`rounded-xl bg-white/80 px-3 py-2 text-sm ${n.d ? 'opacity-60' : 'ring-2 ring-ink/20'}`}>
              <div className="text-[10px] font-black uppercase tracking-wider opacity-60" lang="uk">👩‍🏫 Від викладача</div>
              <div className="mt-0.5 flex items-start gap-2">
                <button onClick={() => save(saved.map((x) => x.id === n.id ? { ...x, d: !x.d } : x))} aria-label={n.d ? 'Undo' : 'Done'}
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-ink text-[10px] font-black ${n.d ? 'bg-ink text-matcha' : ''}`}>{n.d ? '✓' : ''}</button>
                <span className={`min-w-0 flex-1 font-semibold ${n.d ? 'line-through' : ''}`}>{n.t}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {notes.length > 0 && (
        <ul ref={listRef} className="mt-3 flex flex-col gap-1.5" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {notes.map((n) => (
            <li key={n.id} data-note={n.id}
              className={`flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm transition-colors ${n.p && !n.d ? 'bg-orange text-ink' : 'bg-white/40'} ${drag?.id === n.id ? 'shadow-lg ring-2 ring-ink/40' : ''}`}>
              <span onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); setDrag({ id: n.id, order: notes }) }}
                className="cursor-grab touch-none select-none px-0.5 text-base font-black leading-none opacity-40 active:cursor-grabbing" aria-label="Drag to reorder" title="Drag to reorder">⋮⋮</span>
              <button onClick={() => save(saved.map((x) => x.id === n.id ? { ...x, d: !x.d, by: undefined } : x))} aria-label={n.d ? 'Undo' : 'Done'}
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-ink text-[10px] font-black ${n.d ? 'bg-ink text-matcha' : ''}`}>{n.d ? '✓' : ''}</button>
              <span className={`min-w-0 flex-1 font-semibold ${n.d ? 'line-through opacity-50' : ''}`}>{n.t}{n.d && n.by === 't' && <span className="ml-1 text-[11px] font-bold">· закрила викладач</span>}</span>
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

type Todo = ReturnType<typeof useWeekTodo>

/** W1…W8: look back at what was done (✓ all — matcha), the current week (orange), the weeks ahead (open by the programme). */
function WeekChips({ t, cur, view, set }: { t: Todo; cur: number; view: number; set: (n: number) => void }) {
  return (
    <div className="mt-2 flex gap-1" role="tablist" aria-label="Weeks">
      {t.allWeeks.map((x) => {
        const rs = x.n === cur ? t.rows : t.rowsFor(x)
        const full = rs.length > 0 && rs.every((r) => r.done >= r.n)
        const open = x.n <= cur || t.isOpen(x.n)
        return (
          <button key={x.n} disabled={!open} onClick={() => set(x.n)} aria-pressed={x.n === view} title={open ? `Week ${x.n}` : 'Відкриється за програмою'}
            className={`min-w-0 flex-1 rounded-full py-1 text-[11px] font-black transition disabled:opacity-30 ${x.n === view ? 'bg-fg text-bg' : full ? 'bg-matcha text-ink' : x.n === cur ? 'border-2 border-orange text-accent' : 'border border-line'}`}>
            {full && x.n !== view ? '✓' : ''}W{x.n}
          </button>
        )
      })}
    </div>
  )
}

/** Another week's list: done tasks crossed out — see how much is behind you. */
function OtherWeek({ t, n, back }: { t: Todo; n: number; back: () => void }) {
  const x = t.allWeeks.find((k) => k.n === n)
  if (!x) return null
  const rs = t.rowsFor(x)
  const done = rs.filter((r) => r.done >= r.n).length
  const past = x.end < t.today
  return (
    <>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <span className="text-[11px] font-black uppercase tracking-wider text-muted">Week {x.n} · {fmtEn(x.start)}–{fmtEn(x.end)} · {done}/{rs.length} {past ? 'done' : ''}</span>
        <button onClick={back} className="text-xs font-bold underline">← this week</button>
      </div>
      {past && done === rs.length && rs.length > 0 && <div className="rounded-2xl bg-matcha px-4 py-2 text-sm font-bold text-ink" lang="uk">✓ Увесь тиждень зроблено — чудова робота!</div>}
      <div className="flex h-2 gap-1" aria-hidden>{rs.map((r) => <span key={r.key} className={`flex-1 rounded-full ${r.done >= r.n ? 'bg-matcha' : 'bg-grey-200 dark:bg-ink-800'}`} />)}</div>
      <ul className="flex flex-col gap-2">{rs.map((r) => <Row key={r.key} r={{ ...r, today: false }} attn={false} />)}</ul>
    </>
  )
}

export function NextUp({ exclude }: { exclude?: string }) {
  const t = useWeekTodo()
  const here = typeof window !== 'undefined' ? window.location.pathname + window.location.search : ''
  const next = t.rows.find((r) => r.done < r.n && r.to !== here && r.to !== exclude)
  if (!next) return <div className="rounded-2xl bg-matcha px-4 py-3 text-sm font-bold text-ink">✓ Done! Увесь тиждень зроблено — чудова робота.</div>
  return (
    <Link to={next.to} className="flex items-center justify-between gap-3 rounded-2xl border border-orange px-4 py-3 text-left hover:bg-orange/10">
      <span className="min-w-0"><span className="block text-[11px] font-black uppercase tracking-wider text-accent">✓ Done · далі за планом Week {t.week?.n}</span><span className="block truncate text-sm font-bold">{next.title}</span></span>
      <span className="shrink-0 rounded-full bg-fg px-3 py-1 text-xs font-bold text-bg">Go →</span>
    </Link>
  )
}

