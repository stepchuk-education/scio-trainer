import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { supabase } from '../../lib/supabase'
import { Card, Empty, PageHead, Ua } from '../../ui/kit'
import { useToday } from '../../lib/hooks'
import { useStudentData } from './useStudentData'
import { snapshot } from './snapshot'
import { Flags, WeekProgress, examName } from './SnapshotUI'
import { fmtUa } from '../../lib/dates'

interface Row { id: string; name: string; email?: string; last_active?: string | null }

export default function TeacherHome() {
  const { profile } = useSession()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    if (!supabase) { setRows([{ id: 'local', name: localName() || 'Учениця (локально)' }]); return }
    const { data, error } = await supabase.rpc('my_students')
    if (error) { setMsg(error.message); setRows([]); return }
    setRows(data as Row[])
  }, [])
  useEffect(() => { void load() }, [load])

  return (
    <div>
      <PageHead eyebrow="Кабінет викладача" title={<>Привіт, {profile!.name}<span className="text-orange">.</span></>} ua="Де зараз кожен учень і кому з чим потрібна допомога. Натисніть на картку — відкриється повний прогрес." />
      <div className="grid gap-4 lg:grid-cols-2">
        {rows?.length === 0 && <Empty>Поки немає учнів. Додайте учня за email нижче — після того, як він(вона) хоча б раз увійде в застосунок.</Empty>}
        {rows?.map((r) => <StudentCard key={r.id} row={r} />)}
      </div>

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

function StudentCard({ row }: { row: Row }) {
  const today = useToday()
  const { data, loading } = useStudentData(row.id)
  const s = data ? snapshot(data, today) : null
  const mock = s?.mocks[0]
  return (
    <Link to={`/s/${row.id}`} className="group block">
      <Card className={`flex h-full flex-col gap-4 transition group-hover:-translate-y-0.5 ${s?.needsHelp ? 'border-orange' : ''}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="h-title text-3xl">{row.name || row.email}<span className="text-orange">.</span></div>
            <div className="text-xs font-semibold text-muted">{s?.last ? `Остання активність: ${new Date(s.last).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}` : loading ? 'Завантаження…' : 'Ще не займалася'}</div>
          </div>
          {s && <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-black ${s.needsHelp ? 'bg-orange text-ink' : 'bg-matcha text-ink'}`}>{s.needsHelp ? 'Потрібна увага' : 'Все добре'}</span>}
        </div>
        {s && <>
          <WeekProgress s={s} />
          <div>
            <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">Кому з чим допомогти</div>
            <Flags flags={s.flags} max={5} />
          </div>
          <div className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
            <Mini v={s.streak} l="днів поспіль" />
            <Mini v={`${s.activeDays}/7`} l="активних днів" />
            <Mini v={mock ? `${Math.round(mock.score * 10) / 10}` : '—'} l={mock ? `${examName(mock.exam)} · ${fmtUa(mock.date)}` : 'пробний тест'} />
          </div>
        </>}
      </Card>
    </Link>
  )
}

const Mini = ({ v, l }: { v: string | number; l: string }) => (
  <div className="min-w-0"><div className="h-display text-2xl tabular-nums">{v}</div><div className="truncate text-[10px] font-bold uppercase tracking-wider text-muted">{l}</div></div>
)

function localName() {
  try { return JSON.parse(localStorage.getItem('scio.localProfile') ?? '{}').name as string } catch { return '' }
}
