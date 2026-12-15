import { Link } from 'react-router-dom'
import { BackLink } from '../../ui/Back'
import { useSession } from '../../app/session'
import { usePullUp } from '../../lib/pullUp'
import { STATUS_UI } from '../../lib/theory'
import { Card, Empty, PageHead } from '../../ui/kit'

/** “Підтягнути”: what she worked through but has not mastered yet. Not a debt — a way back to the weak spots. */
export default function PullUp() {
  const { profile } = useSession()
  const p = usePullUp(profile!.id)
  const cards = new Set([...p.words.map((w) => w.id), ...p.workout.flatMap((x) => x.words.map((w) => w.id))])
  const sample = [...p.words, ...p.workout.flatMap((x) => x.words)].filter((w, i, a) => a.findIndex((z) => z.id === w.id) === i)
  return (
    <div className="mx-auto max-w-3xl" lang="uk">
      <BackLink fallback="/" />
      <PageHead eyebrow="Pull up" title={<>Підтягнути<span className="text-orange">.</span></>} ua="Завдання зараховані — ти їх опрацювала. Тут те, що ще не стало «своїм»: слова, які не вдалися, і теорія з позначкою ↻ або ?. Повертайся сюди, коли є 10 хвилин." />
      {p.total === 0 ? <Empty>Все опрацьоване засвоєно. Так тримати!</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {cards.size > 0 && (
            <Card tone="matcha" className="flex flex-col gap-3">
              <div className="h-title text-2xl">Words · {cards.size}</div>
              <div className="text-sm font-semibold">{sample.slice(0, 8).map((w) => w.en).join(', ')}{sample.length > 8 ? '…' : ''}</div>
              <p className="text-xs">«Ще ні», забуті під час повторення і ті, що не вдалися у воркауті. Три раунди карток — і вони повернуться в повторення.</p>
              <Link to="/study?set=fix" className="btn btn-dark self-start">Картки · {Math.min(cards.size, 99)}</Link>
            </Card>
          )}
          {p.workout.map((x) => (
            <Card key={x.pack} tone="card" className="flex flex-col gap-3 border border-line">
              <div className="h-title text-xl">Workout · pack {x.pack} · {x.words.length}</div>
              <div className="text-sm font-semibold">{x.words.slice(0, 8).map((w) => w.en).join(', ')}{x.words.length > 8 ? '…' : ''}</div>
              <p className="text-xs text-muted">Слова, які не пройшли всі 5 вправ. Воркаут тільки по них.</p>
              <Link to={`/workout?pack=${x.pack}&scope=left`} className="btn btn-ghost self-start">Воркаут →</Link>
            </Card>
          ))}
          {p.theory.length > 0 && (
            <Card tone="card" className="flex flex-col gap-2 border border-line md:col-span-2">
              <div className="h-title text-xl">Theory & secrets · {p.theory.length}</div>
              <p className="text-xs text-muted">Ти позначила «треба повторити» або «не розумію». Перечитай і зміни позначку на ✓, коли стане ясно. Якщо «?» не минає — напиши вчительці.</p>
              <ul className="mt-1 flex flex-col gap-1.5">
                {p.theory.map((t) => (
                  <li key={t.id}>
                    <Link to={t.to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-fg">
                      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-black ${STATUS_UI[t.status].cls}`}>{STATUS_UI[t.status].icon}</span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{t.kind === 'secret' ? '💡 ' : '📘 '}{t.title}</span><span className="block text-xs text-muted">W{t.week} · {STATUS_UI[t.status].ua}</span></span>
                      <span className="text-muted">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Link to="/train/review" className="rounded-2xl border border-dashed border-line px-4 py-3 text-sm font-semibold hover:border-fg md:col-span-2">Помилки в граматиці та завданнях — у «Growth points» →</Link>
        </div>
      )}
    </div>
  )
}
