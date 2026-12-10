import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { supabase } from '../../lib/supabase'
import { Card, Empty, PageHead, Ua } from '../../ui/kit'
import { useToday } from '../../lib/hooks'
import { useStudentData } from './useStudentData'
import { snapshot } from './snapshot'
import { Flags, WeekProgress, examName } from './SnapshotUI'
import WeekScoreView from '../../ui/WeekScore'
import { weekScore } from '../../lib/weekScore'
import { fmtUa } from '../../lib/dates'
import { readInfo, MODE_UA, type WorkMode } from '../../lib/info'
import { preparation } from '../../lib/readiness'
import { tick, uiSoundOn, setUiSound } from '../../ui/tick'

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
  const toggleOpen = (id: string) => setOpenIds((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id].slice(-2)))
  // the teacher's own order: pinned students first, then her manual order (kept on this device)
  const okey = `scio.teacherOrder.${profile!.id}`
  const [ord, setOrd] = useState<{ pinned: string[]; order: string[] }>(() => { try { return JSON.parse(localStorage.getItem(okey) ?? '') } catch { return { pinned: [], order: [] } } })
  const saveOrd = (o: { pinned: string[]; order: string[] }) => { setOrd(o); localStorage.setItem(okey, JSON.stringify(o)) }
  const sorted = (rows ?? []).slice().sort((a, b) => {
    const pa = ord.pinned.indexOf(a.id), pb = ord.pinned.indexOf(b.id)
    if ((pa >= 0) !== (pb >= 0)) return pa >= 0 ? -1 : 1
    if (pa >= 0) return pa - pb
    const oa = ord.order.indexOf(a.id), ob = ord.order.indexOf(b.id)
    return (oa < 0 ? 1e6 : oa) - (ob < 0 ? 1e6 : ob) || (a.name || '').localeCompare(b.name || '')
  })
  const togglePin = (id: string) => saveOrd({ ...ord, pinned: ord.pinned.includes(id) ? ord.pinned.filter((x) => x !== id) : [...ord.pinned, id] })
  // drag a student card to reorder: while dragging, the list follows the pointer; dropping saves the order
  const [dragId, setDragId] = useState<string | null>(null)
  const [live, setLive] = useState<string[] | null>(null)
  const list = live ? live.map((id) => sorted.find((r) => r.id === id)!).filter(Boolean) : sorted
  const startDrag = (id: string) => { setDragId(id); setLive(sorted.map((r) => r.id)) }
  const dragOver = (overId: string) => {
    if (!dragId || !live || overId === dragId) return
    const next = live.filter((x) => x !== dragId)
    next.splice(next.indexOf(overId) + (live.indexOf(overId) > live.indexOf(dragId) ? 1 : 0), 0, dragId)
    setLive(next)
  }
  const endDrag = () => {
    if (live) saveOrd({ pinned: live.filter((x) => ord.pinned.includes(x)), order: live.filter((x) => !ord.pinned.includes(x)) })
    setDragId(null); setLive(null)
  }
  const shown = (id: string) => (filter === 'all' || statuses[id]?.status === filter) && (modeF === 'all' || statuses[id]?.mode === modeF)

  const load = useCallback(async () => {
    if (!supabase) { setRows([{ id: 'local', name: localName() || 'Учениця (локально)' }]); return }
    const { data, error } = await supabase.rpc('my_students')
    if (error) { setMsg(error.message); setRows([]); return }
    setRows(data as Row[])
  }, [])
  useEffect(() => { void load() }, [load])

  return (
    <div>
      <PageHead eyebrow="Кабінет викладача" title={<>Привіт, {profile!.name}<span className="text-orange">.</span></>} ua="Помаранчевий — потрібна увага, матча — все добре. Натисніть на учня, щоб побачити, з чим допомогти." />
      <Requests onChange={load} />
      {rows && rows.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {([['all', 'Усі'], ['help', 'Потрібна увага'], ['ok', 'Все добре']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${filter === k ? 'bg-fg text-bg' : 'border border-line'}`}>
              {k !== 'all' && <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${k === 'help' ? 'bg-orange' : 'bg-matcha'}`} />}{l} · {k === 'all' ? rows.length : Object.values(statuses).filter((x) => x.status === k).length}
            </button>
          ))}
          <span className="mx-1 self-center text-muted">·</span>
          <SoundToggle />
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
          onDragStart={() => startDrag(r.id)} onDragOver={dragOver} onDragEnd={endDrag} />)}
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

type Status = 'help' | 'ok'
interface RowState { status: Status; mode?: WorkMode }

function StudentRow({ row, onStatus, hidden, open, onToggle, pinned, onPin, dragging, onDragStart, onDragOver, onDragEnd }: {
  row: Row; onStatus: (id: string, s: RowState) => void; hidden: boolean; open: boolean; onToggle: () => void; pinned: boolean; onPin: () => void
  dragging: boolean; onDragStart: () => void; onDragOver: (overId: string) => void; onDragEnd: () => void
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
      if (p.dragging) {
        ev.preventDefault()
        const over = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest('[data-sid]') as HTMLElement | null
        if (over?.dataset.sid) onDragOver(over.dataset.sid)
      }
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
  const pin = data ? { today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results } : null
  const prep = pin ? preparation(pin).total : 0
  const ws = pin && data ? weekScore(pin, data.logs, data.games) : null
  // one status everywhere: needs attention if the help flags say so OR the week score is behind the plan
  const behind = ws ? ws.total < ws.expected - 5 : false
  const status: Status | null = s ? (s.needsHelp || behind ? 'help' : 'ok') : null
  const mode = data ? readInfo(data.settings)?.mode : undefined
  useEffect(() => { if (status) onStatus(row.id, { status, mode }) }, [status, mode, row.id, onStatus])
  if (hidden) return null
  return (
    <li data-sid={row.id} onMouseEnter={() => tick(status === 'help' ? 740 : 980)} className={`overflow-hidden rounded-3xl border bg-card transition duration-150 ${dragging ? 'z-10 scale-[1.02] opacity-90 shadow-2xl' : ''} hover:-translate-y-0.5 hover:shadow-lg ${open ? (status === 'help' ? 'ring-2 ring-orange/70' : 'ring-2 ring-matcha') : ''} ${status === 'help' ? 'border-orange' : status === 'ok' && open ? 'border-matcha' : 'border-line hover:border-fg/40'}`}>
      <button onPointerDown={onDown} onClick={() => { if (press.current?.dragging) return; tick(1200); onToggle() }} title="Натисніть, щоб відкрити · потягніть, щоб пересунути"
        className={`flex w-full select-none items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-grey-200/40 dark:hover:bg-ink-800/60 ${dragging ? 'md:cursor-grabbing' : 'md:cursor-grab'}`} aria-expanded={open}>
        <span className="-ml-2 hidden shrink-0 text-muted opacity-40 md:inline" aria-hidden>⋮⋮</span>
        <span className={`h-3 w-3 shrink-0 rounded-full ${status === 'help' ? 'bg-orange' : status === 'ok' ? 'bg-matcha' : 'bg-grey-300'}`} />
        {pinned && <span className="-ml-1 text-sm" title="Закріплено зверху">📌</span>}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-black">{row.name || row.email}</span>
          <span className="block truncate text-xs font-semibold text-muted">{s?.week ? `Week ${s.week.n} · ` : ''}{s?.last ? `активність ${new Date(s.last).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })}` : loading ? 'завантаження…' : 'ще не займалася'}</span>
        </span>
        {mode && <span className="hidden shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold md:inline">{MODE_UA[mode]}</span>}
        {ws && <span className="shrink-0 text-right text-xs font-bold text-muted"><span className="text-base font-black text-fg tabular-nums">{ws.total}</span>/100<span className="hidden sm:inline"> · бали тижня</span></span>}
        {status && <span className={`hidden shrink-0 rounded-full px-3 py-1 text-xs font-black sm:inline ${status === 'help' ? 'bg-orange text-ink' : 'bg-matcha text-ink'}`}>{status === 'help' ? 'Потрібна увага' : 'Все добре'}</span>}
        <span className="shrink-0 text-muted">{open ? '▴' : '▾'}</span>
      </button>
      {open && s && (
        <div className="flex flex-col gap-4 border-t border-line px-5 py-4">
          {ws && <WeekScoreView s={ws} tone="light" teacher big={false} />}
          <WeekProgress s={s} />
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">З чим допомогти</div>
            <Flags flags={s.flags} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini v={s.streak} l="днів поспіль" />
            <Mini v={`${s.activeDays}/7`} l="активних днів" />
            <Mini v={`${Math.round(prep * 100)}%`} l="готовність до тесту" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/s/${row.id}`} className="btn btn-dark">Відкрити прогрес →</Link>
            <span className="flex-1" />
            <button onClick={onPin} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${pinned ? 'border-orange text-accent' : 'border-line'}`}>{pinned ? '📌 Відкріпити' : '📌 Закріпити зверху'}</button>
          </div>
        </div>
      )}
    </li>
  )
}

function SoundToggle() {
  const [on, setOn] = useState(uiSoundOn())
  return <button onClick={() => { setUiSound(!on); setOn(!on); if (!on) tick(1200) }} title="Звук при наведенні на учня" className="rounded-full border border-line px-3 py-1.5 text-sm font-bold">{on ? '🔊' : '🔇'}</button>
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
