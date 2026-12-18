import { Link } from 'react-router-dom'
import { BackLink } from '../../ui/Back'
import { useSession } from '../../app/session'
import { usePullUp, pullUpBlocks } from '../../lib/pullUp'
import { useState } from 'react'
import { useAccess, useAttempts } from '../../lib/hooks'
import { STATUS_UI } from '../../lib/theory'
import { Empty, PageHead } from '../../ui/kit'

/**
 * “Підтягнути” — the one place for everything she worked through but has not mastered yet:
 * words that did not stick, tasks with a mistake or a skip, theory marked ↻ / ?.
 * Not a debt: the tasks of the week are counted as done; this page only brings her back to the weak spots.
 */
export default function PullUp() {
  const { profile } = useSession()
  const sid = profile!.id
  const p = usePullUp(sid)
  const attempts = useAttempts(sid) ?? []
  const acc = useAccess(sid, profile!.role === 'teacher')
  const blocks = pullUpBlocks(p, attempts, acc.isOpen)
  const [open, setOpen] = useState<string | null>(null)
  return (
    <div className="mx-auto max-w-3xl" lang="uk">
      <BackLink fallback="/" />
      <PageHead eyebrow="Pull up" title={<>Підтягнути<span className="text-orange">.</span></>} ua="Те, що ти вже пройшла, але ще не стало «своїм». Не треба все за раз: обери один блок на кілька хвилин і закрий його. Правильна відповідь прибирає пункт зі списку. Це не борг — завдання тижня вже зараховані." />
      {blocks.length === 0 ? <Empty>Усе опрацьоване засвоєно. Так тримати!</Empty> : (
        <ul className="flex flex-col gap-2.5">
          {blocks.map((b) => {
            const expandable = !!b.sets || b.key === 'theory'
            const body = (
              <>
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-matcha/40 text-xl">{b.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{b.title}</span>
                  <span className="block text-xs font-semibold text-muted">{b.n} {b.unit}{b.rounds ? ' · по 10 за раз' : ''}{b.sets ? ` · ${b.sets.length} ${b.sets.length === 1 ? 'частина' : 'частини'}` : ''}</span>
                </span>
                <span className="shrink-0 rounded-full bg-fg px-2.5 py-1 text-xs font-black text-bg">≈ {b.min} хв</span>
                <span className="shrink-0 text-muted">{expandable ? (open === b.key ? '▴' : '▾') : '→'}</span>
              </>
            )
            return (
              <li key={b.key} className="rounded-3xl border border-line bg-card">
                {expandable
                  ? <button onClick={() => setOpen(open === b.key ? null : b.key)} className="flex w-full items-center gap-3 p-4 text-left">{body}</button>
                  : <Link to={b.to!} className="flex items-center gap-3 p-4">{body}</Link>}
                {open === b.key && b.sets && (
                  <ul className="flex flex-col gap-1.5 px-4 pb-4">
                    {b.sets.map((x) => (
                      <li key={x.key}><Link to={x.to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-fg"><span className="min-w-0 flex-1 truncate text-sm font-bold">{x.title}</span><span className="text-xs text-muted">{x.n} питань · ≈ {Math.max(1, Math.round(x.n * 1.5))} хв</span><span className="text-muted">→</span></Link></li>
                    ))}
                  </ul>
                )}
                {open === b.key && b.key === 'theory' && (
                  <ul className="flex flex-col gap-1.5 px-4 pb-4">
                    {p.theory.map((t) => (
                      <li key={t.id}>
                        <Link to={t.to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-fg">
                          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-black ${STATUS_UI[t.status].cls}`}>{STATUS_UI[t.status].icon}</span>
                          <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{t.kind === 'secret' ? '💡 ' : '📘 '}{t.title}</span><span className="block text-xs text-muted">W{t.week} · {STATUS_UI[t.status].ua} — перечитай і зміни позначку на ✓</span></span>
                          <span className="text-muted">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
