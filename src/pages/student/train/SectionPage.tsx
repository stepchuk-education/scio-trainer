import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAccess, useAttempts, useSettings, useToday } from '../../../lib/hooks'
import { sectionById, sectionWeek, shelfUnits, unitState, sectionCounts, type Unit } from '../../../lib/sections'
import { latestByItem } from '../../../lib/practice'
import { currentWeek } from '../../../lib/program'
import { opensOn } from '../../../lib/access'
import { fmtEn } from '../../../lib/dates'
import { BackLink } from '../../../ui/Back'
import { Gate } from '../../../ui/Gate'
import { PageHead } from '../../../ui/kit'

/** One section (e.g. Listening): its texts / recordings by week. Open weeks first; coming weeks blurred with a date. */
export default function SectionPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const s = sectionById(id)
  const { profile } = useSession()
  const sid = profile!.id
  const acc = useAccess(sid, profile!.role === 'teacher')
  const attempts = useAttempts(sid) ?? []
  const today = useToday()
  const wnow = currentWeek(today, useSettings(sid).attempt2)?.n ?? 1
  if (!s) return <p className="py-10">Not found. <Link to="/train" className="underline">Back</Link></p>
  const shelf = s.shelves.find((x) => x.key === params.get('shelf')) ?? s.shelves[0]
  const units = shelfUnits(shelf)
  const last = latestByItem(attempts)
  const weeks = [...new Set(units.map((u) => u.week))].sort((a, b) => a - b)
  const counts = sectionCounts(s, acc.isOpen)
  const fallback = `/train/c/${s.exam === 'gap' ? 'gap' : 'en'}`

  return (
    <Gate week={sectionWeek(s)}>
      <div className="mx-auto max-w-4xl">
        <BackLink fallback={fallback} />
        <PageHead eyebrow={`${s.exam === 'gap' ? 'GAP' : 'English'} · ${s.range}`} title={<>{s.title}<span className="text-orange">.</span></>}
          right={<div className="text-right text-sm font-bold text-muted">{counts.open} of {counts.all} open</div>} />

        {s.shelves.length > 1 && (
          <div className="mb-6 inline-flex rounded-full border border-line p-1 text-sm font-bold">
            {s.shelves.map((x) => (
              <button key={x.key} onClick={() => setParams({ shelf: x.key }, { replace: true })}
                className={`rounded-full px-4 py-1.5 ${x.key === shelf.key ? 'bg-fg text-bg' : ''}`}>{x.label}</button>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-6">
          {weeks.map((w) => {
            const list = units.filter((u) => u.week === w)
            const open = acc.isOpen(w)
            const date = opensOn(w, acc.attempt2)
            const grid = (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((u) => <UnitTile key={u.key} u={u} st={unitState(u, last)} />)}
              </div>
            )
            return (
              <section key={w}>
                <div className="mb-2 flex items-baseline gap-2">
                  <h2 className="h-title text-lg">Week {w}</h2>
                  {date && open && <span className="text-xs font-bold text-muted">{fmtEn(date)}</span>}
                  {w === wnow && open && <span className="rounded-full border border-current px-2 text-[11px] font-bold">this week</span>}
                  {!open && <span className="rounded-full bg-fg px-2.5 py-0.5 text-[11px] font-bold text-bg">🔒 opens {date ? fmtEn(date) : 'later'}</span>}
                </div>
                {open ? grid : <div className="pointer-events-none select-none opacity-50 blur-[3px]" aria-hidden>{grid}</div>}
              </section>
            )
          })}
        </div>
      </div>
    </Gate>
  )
}

function UnitTile({ u, st }: { u: Unit; st: ReturnType<typeof unitState> }) {
  const n = u.items.length
  const cls = st.state === 'done' ? 'border-matcha bg-matcha/15' : st.state === 'doing' ? 'border-orange' : 'border-line'
  return (
    <Link to={u.to} className={`flex flex-col gap-2 rounded-2xl border-2 p-4 transition hover:-translate-y-0.5 ${cls}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold leading-snug">{u.title}</div>
        {st.state === 'done' && <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-matcha text-xs font-black text-ink">✓</span>}
      </div>
      <div className="mt-auto flex items-center justify-between text-xs font-bold">
        <span className={st.state === 'new' ? 'text-muted' : st.state === 'doing' ? 'text-accent' : ''}>{st.state === 'new' ? `${n} ${n === 1 ? 'question' : 'questions'}` : `${st.correct}/${n} correct`}</span>
        <span className="rounded-full bg-fg px-3 py-1 text-bg">{st.state === 'new' ? 'Start' : st.state === 'doing' ? 'Try again' : 'Review'}</span>
      </div>
    </Link>
  )
}
