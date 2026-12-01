import { Link, useParams } from 'react-router-dom'
import { secretById } from '../../../content/secrets'
import { secretWeek } from '../../../lib/theory'
import { typeById } from '../../../lib/taskTypes'
import { Gate } from '../../../ui/Gate'
import { SecretView, SelfMark } from '../../../ui/Secret'

export default function SecretPage() {
  const { id = '' } = useParams()
  const s = secretById(id)
  if (!s) return <p className="py-10">Not found. <Link to="/train/c/theory" className="underline">Back</Link></p>
  return (
    <Gate week={secretWeek(s)}>
      <div className="mx-auto max-w-2xl">
        <Link to="/train/c/theory" className="text-sm font-bold underline">← Theory & secrets</Link>
        <div className="eyebrow mt-6">💡 Secret · {s.exam === 'all' ? 'both tests' : s.exam === 'gap' ? 'GAP' : 'English'}</div>
        <h1 className="h-display mt-2 text-4xl md:text-6xl">{s.title}<span className="text-orange">.</span></h1>
        <p className="mt-2 text-lg font-semibold text-muted" lang="uk">{s.ua}</p>
        <div className="mt-6"><SecretView s={s} /></div>
        <div className="mt-6"><SelfMark topic={`secret:${s.id}`} /></div>
        <div className="mt-6 flex flex-wrap gap-2">
          {s.types.map((t) => { const tt = typeById(t); return tt && <Link key={t} to={`/train/drill/${t}`} className="btn btn-primary">Try it · {tt.exam === 'gap' ? 'GAP' : 'English'} {tt.en}</Link> })}
          {s.types.length === 0 && <Link to="/train/bet" className="btn btn-primary">Try it · Bet or pass</Link>}
          <Link to="/rules" className="btn btn-ghost">My 3 rules</Link>
        </div>
      </div>
    </Gate>
  )
}
