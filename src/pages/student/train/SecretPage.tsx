import { Link, useParams } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { secretById } from '../../../content/secrets'
import { secretWeek } from '../../../lib/theory'
import { typeById } from '../../../lib/taskTypes'
import { Gate } from '../../../ui/Gate'
import { SecretView, SelfMark } from '../../../ui/Secret'

export default function SecretPage() {
  const { id = '' } = useParams()
  const s = secretById(id)
  if (!s) return <p className="py-10">Не знайдено. <Link to="/train/c/theory" className="underline">Назад</Link></p>
  return (
    <Gate week={secretWeek(s)}>
      <div className="mx-auto max-w-2xl">
        <BackLink fallback="/train/c/theory" />
        <div className="eyebrow mt-6">💡 Секретик · {s.exam === 'all' ? 'обидва тести' : s.exam === 'gap' ? 'GAP' : 'English'}</div>
        <h1 className="h-display mt-2 text-4xl md:text-6xl">{s.title}<span className="text-orange">.</span></h1>
        <p className="mt-2 text-lg font-semibold text-muted" lang="uk">{s.ua}</p>
        <div className="mt-6"><SecretView s={s} /></div>
        <div className="mt-6"><SelfMark topic={`secret:${s.id}`} /></div>
        <div className="mt-6 flex flex-wrap gap-2">
          {s.types.map((t) => { const tt = typeById(t); return tt && <Link key={t} to={`/train/drill/${t}`} className="btn btn-primary">Спробувати · {tt.exam === 'gap' ? 'GAP' : 'English'} · {tt.ua}</Link> })}
          {s.types.length === 0 && <Link to="/train/bet" className="btn btn-primary">Спробувати · Bet or pass</Link>}
          <Link to="/rules" className="btn btn-ghost">Мої 3 правила</Link>
        </div>
      </div>
    </Gate>
  )
}
