import { Link } from 'react-router-dom'
import { BackLink } from '../../ui/Back'
import { useSession } from '../../app/session'
import { usePullUp } from '../../lib/pullUp'
import { useAccess, useAttempts } from '../../lib/hooks'
import { STATUS_UI } from '../../lib/theory'
import { Empty, PageHead } from '../../ui/kit'
import { MistakeCards } from './train/Review'

/**
 * “Підтягнути” — the one place for everything she worked through but has not mastered yet:
 * words that did not stick, tasks with a mistake or a skip, theory marked ↻ / ?.
 * Not a debt: the tasks of the week are counted as done; this page only brings her back to the weak spots.
 */
export default function PullUp() {
  const { profile } = useSession()
  const sid = profile!.id
  const p = usePullUp(sid)
  const attempts = (useAttempts(sid) ?? []).filter((a) => !a.item_id.startsWith('ww:'))
  const acc = useAccess(sid, profile!.role === 'teacher')
  const words = [...p.words, ...p.workout.flatMap((x) => x.words)].filter((w, i, a) => a.findIndex((z) => z.id === w.id) === i)
  const Section = ({ n, title, ua, children }: { n: number; title: string; ua: string; children: React.ReactNode }) => (
    <section className="rounded-3xl border border-line bg-card p-5">
      <div className="flex items-baseline justify-between gap-3"><h2 className="h-title text-xl">{title}</h2><span className="rounded-full bg-matcha px-2.5 py-0.5 text-sm font-black text-ink tabular-nums">{n}</span></div>
      <p className="mt-1 text-xs text-muted" lang="uk">{ua}</p>
      <div className="mt-3">{children}</div>
    </section>
  )
  return (
    <div className="mx-auto max-w-3xl" lang="uk">
      <BackLink fallback="/" />
      <PageHead eyebrow="Pull up" title={<>Підтягнути<span className="text-orange">.</span></>} ua="Усе, що ти вже опрацювала, але ще не стало «своїм»: слова, завдання з помилкою чи пропуском, теорія з ↻ або ?. Це не борг — завдання тижня зараховані. Правильна відповідь прибирає пункт зі списку." />
      {p.total === 0 ? <Empty>Усе опрацьоване засвоєно. Так тримати!</Empty> : (
        <div className="flex flex-col gap-4">
          {words.length > 0 && (
            <Section n={words.length} title="Words" ua="«Ще ні», забуті під час повторення і ті, що не вдалися у воркауті.">
              <div className="text-sm font-semibold">{words.slice(0, 10).map((w) => w.en).join(', ')}{words.length > 10 ? '…' : ''}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/study?set=fix" className="btn btn-dark">Картки · {words.length}</Link>
                {p.workout.map((x) => <Link key={x.pack} to={`/workout?pack=${x.pack}&scope=left`} className="btn btn-ghost">Воркаут · pack {x.pack} · {x.words.length}</Link>)}
              </div>
            </Section>
          )}
          {p.tasks.total > 0 && (
            <Section n={p.tasks.total} title="Tasks" ua="Завдання, де остання відповідь була з помилкою або пропуском — за типами, як на тесті. Відкрий тип — і пройди лише їх.">
              <MistakeCards attempts={attempts} isOpen={acc.isOpen} />
            </Section>
          )}
          {p.theory.length > 0 && (
            <Section n={p.theory.length} title="Theory & secrets" ua="Ти позначила «треба повторити» або «не розумію». Перечитай і зміни позначку на ✓, коли стане ясно. Якщо «?» не минає — напиши викладачу.">
              <ul className="flex flex-col gap-1.5">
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
            </Section>
          )}
        </div>
      )}
    </div>
  )
}
