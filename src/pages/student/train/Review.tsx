import { Link, Navigate } from 'react-router-dom'
import { reviewMcq, reviewWf, statKey } from '../../../lib/items'
import { labelOf } from '../../../lib/insights'
import { growthPoints } from '../../../lib/practice'
import type { ItemAttempt } from '../../../lib/types'

/** The old “Growth points” page is now part of “Підтягнути”. */
export default function Review() {
  return <Navigate to="/pullup" replace />
}

/** Tasks whose last answer was wrong or skipped, grouped by task type (as on the test); texts — one entry per text. */
export function MistakeCards({ attempts, isOpen }: { attempts: ItemAttempt[]; isOpen: (week: number) => boolean }) {
  const wf = growthPoints(reviewWf().filter((i) => isOpen(i.week)), attempts)
  const all = growthPoints(reviewMcq().filter((i) => isOpen(i.week)), attempts)
  const byType = [...all.filter((i) => !i.set).reduce((m, i) => { const k = statKey(i.id); return m.set(k, [...(m.get(k) ?? []), i]) }, new Map<string, typeof all>()).entries()]
  const sets = [...all.filter((i) => i.set).reduce((m, i) => m.set(i.set!, [...(m.get(i.set!) ?? []), i]), new Map<string, typeof all>()).entries()]
  if (!wf.length && !all.length) return null
  const row = (key: string, title: string, sub: string, to: string, n: number) => (
    <li key={key}>
      <Link to={to} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 hover:border-fg">
        <span className="grid h-7 min-w-7 shrink-0 place-items-center rounded-full bg-orange-100 px-1.5 text-xs font-black text-ink tabular-nums">{n}</span>
        <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{title}</span>{sub && <span className="block truncate text-xs text-muted">{sub}</span>}</span>
        <span className="text-muted">→</span>
      </Link>
    </li>
  )
  return (
    <ul className="mt-1 flex flex-col gap-1.5">
      {wf.length > 0 && row('wf', 'Word formation', wf.slice(0, 6).map((w) => w.base.toLowerCase()).join(', '), '/train/review/go?kind=wf', wf.length)}
      {byType.sort((a, b) => b[1].length - a[1].length).map(([k, items]) => row(k, labelOf(k), '', `/train/review/go?kind=mcq&type=${encodeURIComponent(k)}`, items.length))}
      {sets.map(([key, items]) => {
        const it = items[0]
        return row(key, `${it.audio ? '🎧 Listening' : '📖 Reading'} · ${it.audio?.title || it.passage?.title || ''}`, items.length === 1 ? '1 питання' : `${items.length} питання`, `/train/review/go?kind=set&set=${encodeURIComponent(key)}`, items.length)
      })}
    </ul>
  )
}
