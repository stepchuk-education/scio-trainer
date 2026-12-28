import { mathsOn } from '../../lib/mathWords'
import { useCallback, useEffect, useRef, useState } from 'react'
import { perDayOf } from '../../lib/dailyWords'
import { planOf } from '../../lib/wordPlan'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { supabase } from '../../lib/supabase'
import { Card, Empty, PageHead, Ua } from '../../ui/kit'
import { useToday } from '../../lib/hooks'
import { useStudentData } from './useStudentData'
import { snapshot } from './snapshot'
import { HelpFlags, PlanBars, lastSeen } from './SnapshotUI'
import { studentStatus, STATUS_DOT, STATUS_LABEL } from '../../lib/status'
import { FLAGS, useTeacherPrefs, type FlagKey } from '../../lib/teacherPrefs'
import { weekScore } from '../../lib/weekScore'
import { addDays, fmtUa } from '../../lib/dates'
import { weekSoFar } from '../../lib/program'
import { fmtMin } from './Activity'
import { practiceMinutes } from '../../lib/weekScore'
import type { StudentData } from './useStudentData'
import { readInfo, MODE_UA, type WorkMode } from '../../lib/info'
import { preparation } from '../../lib/readiness'
import { saveReportSnapshot } from '../../lib/reportSnapshot'
import { parentSnapshot } from '../../lib/parentReport'
import { weekSummary } from '../../lib/summary'
import { planStatus } from '../../lib/progress'
import { tick } from '../../ui/tick'

interface Row { id: string; name: string; email?: string; last_active?: string | null }

export default function TeacherHome() {
  const { profile } = useSession()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState<'all' | Status>('all')
  const [modeF, setModeF] = useState<'all' | WorkMode>('all')
  const [statuses, setStatuses] = useState<Record<string, RowState>>({})
  const onStatus = useCallback((id: string, st: RowState) => setStatuses((m) => (m[id]?.status === st.status && m[id]?.mode === st.mode ? m : { ...m, [id]: st })), [])
  // at most two students open at once: opening a third closes the one opened first
  const [openIds, setOpenIds] = useState<string[]>([])
  // one student card open at a time
  const toggleOpen = (id: string) => setOpenIds((xs) => (xs.includes(id) ? [] : [id]))
  // the teacher's own order, pinned students and flags — the same on every device (teacher_prefs, SQL 009)
  const tp = useTeacherPrefs(profile!.id)
  const ord = tp.prefs
  const saveOrd = (o: { pinned: string[]; order: string[] }) => tp.save({ ...tp.prefs, ...o })
  const [flagF, setFlagF] = useState<FlagKey | null>(null)
  const sorted = (rows ?? []).slice().sort((a, b) => {
    const pa = ord.pinned.indexOf(a.id), pb = ord.pinned.indexOf(b.id)
    if ((pa >= 0) !== (pb >= 0)) return pa >= 0 ? -1 : 1
    if (pa >= 0) return pa - pb
    const oa = ord.order.indexOf(a.id), ob = ord.order.indexOf(b.id)
    return (oa < 0 ? 1e6 : oa) - (ob < 0 ? 1e6 : ob) || (a.name || '').localeCompare(b.name || '')
  })
  const togglePin = (id: string) => saveOrd({ ...ord, pinned: ord.pinned.includes(id) ? ord.pinned.filter((x) => x !== id) : [...ord.pinned, id] })
  // drag a student card to reorder: while dragging, the list follows the pointer; dropping saves the order.
  // Kept in refs: the pointer listeners live for the whole drag and must see the latest order.
  const [dragId, setDragId] = useState<string | null>(null)
  const [live, setLive] = useState<string[] | null>(null)
  const dragRef = useRef<{ id: string; order: string[] } | null>(null)
  const list = live ? live.map((id) => sorted.find((r) => r.id === id)!).filter(Boolean) : sorted
  const startDrag = (id: string) => { const order = sorted.map((r) => r.id); dragRef.current = { id, order }; setDragId(id); setLive(order) }
  /** Place the dragged card by the pointer's height: above the first card whose middle is below the pointer. */
  const dragMove = (y: number) => {
    const d = dragRef.current; if (!d) return
    const others = d.order.filter((x) => x !== d.id)
    let at = others.length
    for (let k = 0; k < others.length; k++) {
      const el = document.querySelector(`[data-sid="${others[k]}"]`) as HTMLElement | null
      if (!el || !el.offsetParent) continue
      const r = el.getBoundingClientRect()
      if (y < r.top + r.height / 2) { at = k; break }
    }
    const next = [...others]; next.splice(at, 0, d.id)
    if (next.join() !== d.order.join()) { d.order = next; setLive(next) }
  }
  const endDrag = () => {
    const d = dragRef.current
    if (d) saveOrd({ pinned: d.order.filter((x) => ord.pinned.includes(x)), order: d.order.filter((x) => !ord.pinned.includes(x)) })
    dragRef.current = null; setDragId(null); setLive(null)
  }
  const shown = (id: string) => (filter === 'all' || statuses[id]?.status === filter) && (modeF === 'all' || statuses[id]?.mode === modeF) && (!flagF || !!ord.flags[id]?.[flagF])

  const load = useCallback(async () => {
    if (!supabase) { setRows([{ id: 'local', name: localName() || 'Учениця (локально)' }]); return }
    const { data, error } = await supabase.rpc('my_students')
    if (error) { setMsg(error.message); setRows([]); return }
    setRows(data as Row[])
  }, [])
  useEffect(() => { void load() }, [load])

  return (
    <div>
      <PageHead eyebrow="Кабінет викладача" title={<>Привіт, {profile!.name}<span className="text-orange">.</span></>} ua="Матча — все добре, сірий — трохи відстає, помаранчевий — потрібна увага. Натисніть на учня, щоб побачити, з чим допомогти." />
      <Requests onChange={load} />
      {rows && rows.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {([['all', 'Усі'], ['help', 'Потрібна увага'], ['slight', 'Трохи відстає'], ['ok', 'Все добре']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${filter === k ? 'bg-fg text-bg' : 'border border-line'}`}>
              {k !== 'all' && <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${k === 'help' ? 'bg-orange' : k === 'slight' ? 'bg-grey-300' : 'bg-matcha'}`} />}{l} · {k === 'all' ? rows.length : Object.values(statuses).filter((x) => x.status === k).length}
            </button>
          ))}
          <span className="mx-1 self-center text-muted">·</span>
          {FLAGS.map((f) => { const n = rows.filter((r) => ord.flags[r.id]?.[f.k]).length; return (
            <button key={f.k} onClick={() => setFlagF(flagF === f.k ? null : f.k)} aria-pressed={flagF === f.k} title={f.ua}
              className={`rounded-full px-3 py-1.5 text-sm font-bold ${flagF === f.k ? 'bg-fg text-bg' : 'border border-line'} ${n ? '' : 'opacity-40'}`}>{f.icon} {n}</button>
          ) })}
          <span className="mx-1 self-center text-muted">·</span>
          {([['self', MODE_UA.self], ['teacher', MODE_UA.teacher]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setModeF(modeF === k ? 'all' : k)} aria-pressed={modeF === k} className={`rounded-full px-4 py-1.5 text-sm font-bold ${modeF === k ? 'bg-fg text-bg' : 'border border-line'}`}>{l} · {Object.values(statuses).filter((x) => x.mode === k).length}</button>
          ))}
        </div>
      )}
      <ul className="flex max-w-3xl flex-col gap-2">
        {rows?.length === 0 && <Empty>Поки немає учнів. Додайте учня за email нижче — після того, як він(вона) хоча б раз увійде в застосунок.</Empty>}
        {list.map((r) => <StudentRow key={r.id} row={r} onStatus={onStatus} hidden={!shown(r.id)} open={openIds.includes(r.id)} onToggle={() => toggleOpen(r.id)}
          pinned={ord.pinned.includes(r.id)} onPin={() => togglePin(r.id)} dragging={dragId === r.id}
          flags={ord.flags[r.id] ?? {}} onFlag={(f) => tp.toggleFlag(r.id, f)}
          onDragStart={() => startDrag(r.id)} onDragMove={dragMove} onDragEnd={endDrag} />)}
      </ul>

      {supabase && (
        <Card className="mt-8 max-w-xl">
          <div className="h-title text-xl">Додати учня</div>
          <p className="mt-1 text-sm"><Ua>Учень спершу має один раз увійти в застосунок зі своїм email. Потім введіть цей email тут.</Ua></p>
          <form className="mt-4 flex gap-2" onSubmit={async (e) => {
            e.preventDefault(); setMsg('')
            const { error } = await supabase!.rpc('link_student', { student_email: email.trim() })
            if (error) setMsg(error.message.includes('not found') ? 'Такого користувача ще немає — нехай спершу увійде в застосунок.' : error.message)
            else { setEmail(''); setMsg('Додано ✓'); void load() }
          }}>
            <input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email учня" />
            <button className="btn btn-primary">Додати</button>
          </form>
          {msg && <p className="mt-3 text-sm font-bold">{msg}</p>}
        </Card>
      )}
    </div>
  )
}

type Status = 'help' | 'slight' | 'ok'
interface RowState { status: Status; mode?: WorkMode }

function StudentRow({ row, onStatus, hidden, open, onToggle, pinned, onPin, dragging, onDragStart, onDragMove, onDragEnd, flags, onFlag }: {
  row: Row; onStatus: (id: string, s: RowState) => void; hidden: boolean; open: boolean; onToggle: () => void; pinned: boolean; onPin: () => void
  flags: Partial<Record<FlagKey, string>>; onFlag: (f: FlagKey) => void
  dragging: boolean; onDragStart: () => void; onDragMove: (y: number) => void; onDragEnd: () => void
}) {
  // mouse: press and move to drag the card; a click without moving still opens it.
  // (on a phone a finger drag scrolls the page, so there the order is set with 📌 and on the laptop)
  const press = useRef<{ x: number; y: number; dragging: boolean } | null>(null)
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    press.current = { x: e.clientX, y: e.clientY, dragging: false }
    const move = (ev: PointerEvent) => {
      const p = press.current; if (!p) return
      if (!p.dragging && Math.hypot(ev.clientX - p.x, ev.clientY - p.y) > 8) { p.dragging = true; onDragStart() }
      if (p.dragging) { ev.preventDefault(); onDragMove(ev.clientY) }
    }
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
      if (press.current?.dragging) { onDragEnd(); setTimeout(() => { press.current = null }, 0) } else press.current = null
    }
    window.addEventListener('pointermove', move, { passive: false }); window.addEventListener('pointerup', up)
  }
  const today = useToday()
  const { data, loading } = useStudentData(row.id)
  const s = data ? snapshot(data, today) : null
  const pin = data ? { today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, packs: planOf(data.settings).packs, maths: mathsOn(data.settings), perDay: perDayOf(data.settings), attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results } : null
  const prep = pin ? preparation(pin).total : 0
  // the parents' report: the same readiness and week in short as on the platform
  useEffect(() => {
    if (!data || !pin) return
    saveReportSnapshot(row.id, prep, parentSnapshot(pin, { logs: data.logs, games: data.games, workout: data.workout, customCount: data.custom.length, gap: readInfo(data.settings)?.tests !== 'en' }, readInfo(data.settings)?.tests ?? 'both'))
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps
  const ws = pin && data ? weekScore(pin, data.logs, data.games, data.workout) : null
  // one status everywhere (lib/status, computed in the snapshot)
  const st = s ? s.status : null
  const status: Status | null = st ? (st.key === 'help' ? 'help' : st.key === 'ok' ? 'ok' : 'slight') : null
  const mode = data ? readInfo(data.settings)?.mode : undefined
  useEffect(() => { if (status) onStatus(row.id, { status, mode }) }, [status, mode, row.id, onStatus])
  if (hidden) return null
  return (
    <li data-sid={row.id} onMouseEnter={() => tick(status === 'help' ? 740 : 980)} className={`overflow-hidden rounded-3xl border bg-card transition duration-150 ${dragging ? 'z-10 scale-[1.02] opacity-90 shadow-2xl' : ''} hover:-translate-y-0.5 hover:shadow-lg ${open ? (status === 'help' ? 'ring-2 ring-orange/70' : status === 'ok' ? 'ring-2 ring-matcha' : 'ring-2 ring-grey-300') : ''} ${status === 'help' ? 'border-orange' : status === 'ok' ? 'border-2 border-matcha' : status === 'slight' ? 'border-orange/60' : 'border-line hover:border-fg/40'}`}>
      <div className="flex items-stretch">
      <button onPointerDown={onDown} onClick={() => { if (press.current?.dragging) return; tick(1200); onToggle() }} title="Натисніть, щоб відкрити · потягніть, щоб пересунути"
        className={`flex w-full select-none items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-grey-200/40 dark:hover:bg-ink-800/60 ${dragging ? 'md:cursor-grabbing' : 'md:cursor-grab'}`} aria-expanded={open}>
        <span className="-ml-2 hidden shrink-0 text-muted opacity-40 md:inline" aria-hidden>⋮⋮</span>
        <span className={`h-3 w-3 shrink-0 rounded-full ${st ? STATUS_DOT[st.key] : 'bg-grey-300'}`} />
        <span className="min-w-[11rem] flex-1">
          <span className="flex items-center gap-1.5 truncate text-lg font-black">{row.name || row.email}{FLAGS.filter((f) => flags[f.k]).map((f) => <span key={f.k} className="text-sm" title={`${f.ua} · ${flags[f.k]}`}>{f.icon}</span>)}</span>
          <span className="block text-xs font-semibold text-muted">{s?.week ? `Week ${s.week.n} · ` : ''}{s ? <span className="whitespace-nowrap">востаннє: <b className={s.idle != null && s.idle >= 2 ? 'text-accent' : 'text-fg'}>{lastSeen(s.last, today)}</b></span> : loading ? 'завантаження…' : ''}</span>
        </span>
        {mode && <span className="hidden shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold xl:inline">{MODE_UA[mode]}</span>}
        {ws && <span className="shrink-0 text-right text-xs font-bold text-muted"><span className="text-base font-black text-fg tabular-nums">{ws.total}</span>/100<span className="hidden sm:inline"> · бали тижня</span></span>}
        {st && <span className={`hidden min-w-0 max-w-[16rem] truncate sm:inline ${STATUS_LABEL[st.key]}`} title={st.reason}>{st.key === 'help' ? st.ua : st.key === 'ok' ? 'Все добре' : st.ua}</span>}
        {st?.note && <span className="hidden shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-muted lg:inline" title={st.note}>↻ є що підтягнути</span>}
        <span className="shrink-0 text-muted">{open ? '▴' : '▾'}</span>
      </button>
      {/* pin: list order, not an action for the student — so it lives here, apart from the flags */}
      <button onClick={onPin} title={pinned ? 'Відкріпити' : 'Закріпити зверху'} aria-label={pinned ? 'Відкріпити' : 'Закріпити зверху'} aria-pressed={pinned}
        className={`shrink-0 border-l border-line px-3 text-base transition ${pinned ? '' : 'opacity-25 grayscale hover:opacity-100 hover:grayscale-0'}`}>📌</button>
      </div>
      {open && s && (
        <div className="flex flex-col gap-3.5 border-t border-line px-4 py-3.5 md:px-5">
          <PlanBars s={s} ws={ws} />
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">З чим допомогти</div>
            <HelpFlags s={s} />
          </div>
          {data && <TimeWeek data={data} today={today} />}
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini v={s.streak} l="днів поспіль" />
            <Mini v={`${s.activeDays}/${s.dayN}`} l={`активних днів · ${s.dayN}-й день тижня`} />
            <Mini v={`${Math.round(prep * 100)}%`} l="готовність" />
          </div>
          <div className="flex items-center gap-1.5">
            <Link to={`/s/${row.id}`} className="btn btn-dark !min-h-10 shrink-0 !px-4 text-sm">Відкрити прогрес →</Link>
            <span className="flex-1" />
            {FLAGS.map((f) => (
              <button key={f.k} onClick={() => onFlag(f.k)} title={flags[f.k] ? `${f.ua} · з ${flags[f.k]}` : f.ua} aria-label={f.ua} aria-pressed={!!flags[f.k]}
                className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm ${flags[f.k] ? 'border-fg bg-fg' : 'border-line opacity-60 grayscale hover:opacity-100 hover:grayscale-0'}`}>{f.icon}</button>
            ))}
          </div>
        </div>
      )}
    </li>
  )
}

/** Active minutes on each day of the current programme week (same rules as the week score); days ahead stay empty. */
function TimeWeek({ data, today }: { data: StudentData; today: string }) {
  const days = weekSoFar(today, data.settings.attempt2).all
  const mins = days.map((d) => d > today ? 0 : Math.round(practiceMinutes([...data.attempts, ...data.workout], data.logs, data.games, data.marks, d, d).total))
  const top = Math.max(30, ...mins)
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[11px] font-bold uppercase tracking-wider text-muted">
        <span>Час на платформі</span><span className="normal-case tracking-normal">цей тиждень: <b className="text-fg">{fmtMin(mins.reduce((a, b) => a + b, 0))}</b></span>
      </div>
      <div className="flex items-end gap-1">
        {days.map((d, k) => (
          <div key={d} className="flex min-w-0 flex-1 flex-col items-center" title={`${fmtUa(d)} · ${fmtMin(mins[k])}`}>
            <span className={`min-h-6 text-center text-[10px] font-black leading-tight tabular-nums ${mins[k] ? '' : 'opacity-30'}`}>{mins[k] ? fmtMin(mins[k]) : d > today ? '' : '·'}</span>
            <div className="flex h-8 w-full items-end"><div className={`w-full rounded-t ${mins[k] ? 'bg-matcha' : 'bg-grey-200 dark:bg-ink-800'}`} style={{ height: mins[k] ? `${Math.max(12, (mins[k] / top) * 100)}%` : '2px' }} /></div>
            <span className={`text-[10px] font-bold ${d === today ? 'text-accent' : 'text-muted'}`}>{['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(d + 'T12:00:00').getDay()]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

const Mini = ({ v, l }: { v: string | number; l: string }) => (
  <div className="min-w-0"><div className="h-display text-2xl tabular-nums">{v}</div><div className="truncate text-[10px] font-bold uppercase tracking-wider text-muted">{l}</div></div>
)

interface Req { id: string; name: string; email: string; created_at: string; status: 'pending' | 'blocked' }

/** New sign-ups wait here until the teacher accepts them (SQL 005). */
function Requests({ onChange }: { onChange: () => void }) {
  const [list, setList] = useState<Req[] | null>(null)
  const [missing, setMissing] = useState(false)
  const [showBlocked, setShowBlocked] = useState(false)
  const [busy, setBusy] = useState('')
  const load = useCallback(async () => {
    if (!supabase) return
    const { data, error } = await supabase.rpc('pending_students')
    if (error) { setMissing(true); setList([]); return }
    setList(data as Req[])
  }, [])
  useEffect(() => { void load() }, [load])
  if (!supabase) return null
  if (missing) return <p className="mb-4 rounded-2xl bg-orange-100 p-3 text-sm font-semibold text-ink">Щоб нові учні чекали вашого підтвердження, запустіть у Supabase SQL з файлу supabase/migrations/005_access.sql.</p>
  const pending = (list ?? []).filter((r) => r.status === 'pending')
  const blocked = (list ?? []).filter((r) => r.status === 'blocked')
  const act = async (fn: 'approve_student' | 'block_student', id: string) => {
    setBusy(id)
    try { const { error } = await supabase!.rpc(fn, { sid: id }); if (error) alert(error.message) } finally { setBusy(''); void load(); onChange() }
  }
  if (!pending.length && !blocked.length) return null
  return (
    <section className="mb-6 max-w-3xl">
      {pending.length > 0 && (
        <Card tone="orange" className="flex flex-col gap-3">
          <div className="h-title text-xl">Нові заявки · {pending.length}</div>
          <p className="text-sm font-semibold opacity-80">Ці люди зареєструвалися, але ще не мають доступу до завдань. Прийміть учнів школи — інші залишаться без доступу.</p>
          <ul className="flex flex-col gap-2">
            {pending.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-bg/90 px-4 py-3 text-fg">
                <div className="min-w-0">
                  <div className="font-black">{r.name || 'Без імені'}</div>
                  <div className="truncate text-xs text-muted">{r.email} · {new Date(r.created_at).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button className="btn btn-matcha !min-h-9 text-sm" disabled={busy === r.id} onClick={() => void act('approve_student', r.id)}>Прийняти</button>
                  <button className="btn btn-ghost !min-h-9 text-sm" disabled={busy === r.id} onClick={() => { if (confirm(`Відхилити ${r.email}? Доступу не буде.`)) void act('block_student', r.id) }}>Відхилити</button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {blocked.length > 0 && (
        <div className="mt-2 text-sm">
          <button className="font-bold text-muted underline" onClick={() => setShowBlocked(!showBlocked)}>Відхилені · {blocked.length}</button>
          {showBlocked && (
            <ul className="mt-2 flex flex-col gap-1.5">
              {blocked.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
                  <span className="truncate">{r.name || 'Без імені'} · <span className="text-muted">{r.email}</span></span>
                  <button className="text-xs font-bold underline" disabled={busy === r.id} onClick={() => void act('approve_student', r.id)}>Все ж прийняти</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function localName() {
  try { return JSON.parse(localStorage.getItem('scio.localProfile') ?? '{}').name as string } catch { return '' }
}
