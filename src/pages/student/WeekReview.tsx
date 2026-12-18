import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useTheoryMarks } from '../../lib/hooks'
import { markTheory } from '../../lib/repo'
import { STATUS_UI, theoryTopics } from '../../lib/theory'
import type { TheoryStatus } from '../../lib/types'
import { BackLink } from '../../ui/Back'
import { PageHead } from '../../ui/kit'

/* The end of the week: every theory topic and secret of the week once more, in one short list.
   She opens what she wants to re-read and marks each one honestly: ✓ got it · ↻ need to review · ? don't get it.
   ↻ and ? go to “Підтягнути” and to the teacher. All marked = the week's theory is closed. */
export default function WeekReview() {
  const { profile } = useSession()
  const sid = profile!.id
  const [p] = useSearchParams()
  const n = Number(p.get('w')) || 1
  const marks = useTheoryMarks(sid)
  const topics = theoryTopics().filter((t) => t.week === n)
  const done = topics.filter((t) => marks.get(t.id)?.status).length
  return (
    <div className="mx-auto max-w-2xl" lang="uk">
      <BackLink fallback="/" />
      <PageHead eyebrow={`Week ${n} · review`} title={<>Повторення тижня<span className="text-orange">.</span></>} ua="Усі теми й секретики цього тижня. Пробіжись очима, відкрий те, що забулося, і чесно відміть кожну: ✓ — зрозуміла, ↻ — треба повторити, ? — не розумію. ↻ і ? підуть у «Підтягнути» і до викладача." />
      <div className="mb-3 text-sm font-bold">Відмічено {done} з {topics.length}{done === topics.length && topics.length ? ' ✓ — теорію тижня закрито' : ''}</div>
      <ul className="flex flex-col gap-2">
        {topics.map((t) => {
          const cur = marks.get(t.id)?.status ?? null
          return (
            <li key={t.id} className={`rounded-2xl border bg-card p-3 ${cur ? 'border-line' : 'border-orange'}`}>
              <div className="flex items-start gap-3">
                <Link to={t.to} className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{t.kind === 'secret' ? '💡 ' : '📘 '}{t.title} <span className="text-muted">→</span></span>
                  <span className="block text-xs text-muted">{t.ua}</span>
                </Link>
                <div className="flex shrink-0 gap-1">
                  {(Object.keys(STATUS_UI) as TheoryStatus[]).map((s) => {
                    const u = STATUS_UI[s]
                    const on = cur === s
                    return (
                      <button key={s} onClick={() => { if (!on) void markTheory(sid, t.id, s) }} title={u.ua} aria-label={u.ua} aria-pressed={on}
                        className={`grid h-9 w-9 place-items-center rounded-full text-sm font-black ${on ? `${u.cls} ring-2 ring-fg` : 'border border-line hover:bg-grey-200 dark:hover:bg-ink-800'}`}>{u.icon}</button>
                    )
                  })}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">✓ — зрозуміла, запам’ятала · ↻ — треба повторити · ? — не розумію (напиши викладачу в нотатках).</p>
    </div>
  )
}
