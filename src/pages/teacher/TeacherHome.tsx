import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { supabase } from '../../lib/supabase'
import { Card, Empty, PageHead, Ua } from '../../ui/kit'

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
      <PageHead eyebrow="Кабінет викладача" title={<>Привіт, {profile!.name}<span className="text-orange">.</span></>} ua="Оберіть учня, щоб побачити прогрес, програму й результати." />
      <div className="grid gap-4 md:grid-cols-2">
        {rows?.length === 0 && <Empty>Поки немає учнів. Додайте учня за email нижче — після того, як він(вона) хоча б раз увійде в застосунок.</Empty>}
        {rows?.map((r) => (
          <Link key={r.id} to={`/s/${r.id}`}>
            <Card tone="orange" className="transition-transform hover:-translate-y-0.5">
              <div className="h-title text-3xl">{r.name || r.email}</div>
              {r.email && <div className="text-sm font-semibold opacity-80">{r.email}</div>}
              <div className="mt-6 text-sm font-bold">{r.last_active ? `Остання активність: ${new Date(r.last_active).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Ще не займалася'} →</div>
            </Card>
          </Link>
        ))}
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

function localName() {
  try { return JSON.parse(localStorage.getItem('scio.localProfile') ?? '{}').name as string } catch { return '' }
}
