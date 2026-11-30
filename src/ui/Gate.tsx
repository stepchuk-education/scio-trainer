import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../app/session'
import { useAccess } from '../lib/hooks'
import { opensOn } from '../lib/access'
import { fmtEn } from '../lib/dates'

/** Renders children only if the program week is open for the student (teacher: always). */
export function Gate({ week, children }: { week: number; children: ReactNode }) {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  if (acc.isOpen(week)) return <>{children}</>
  const d = opensOn(week, acc.attempt2)
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="text-5xl">🔒</div>
      <div className="h-display mt-4 text-4xl">Opens {d ? fmtEn(d) : 'later'}<span className="text-orange">.</span></div>
      <p className="mt-3 font-semibold">This is part of week {week}. It will open on schedule.</p>
      <p className="text-sm text-muted" lang="uk">Відкриється за програмою. Анастасія може відкрити раніше.</p>
      <Link to="/train" className="btn btn-primary mt-8">Back to Train</Link>
    </div>
  )
}

/** Small label for teacher: when this opens for the student. */
export function OpensPill({ week }: { week: number }) {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const d = opensOn(week, acc.attempt2)
  if (!d) return null
  const openForStudent = week <= acc.cur || acc.unlocked.has(week)
  if (acc.teacher) return <span className="inline-flex rounded-full border border-current px-2.5 py-0.5 text-xs font-bold opacity-80">у учня з {d.slice(8)}.{d.slice(5, 7)}</span>
  if (openForStudent) return null
  return <span className="inline-flex rounded-full border border-current px-2.5 py-0.5 text-xs font-bold">🔒 {fmtEn(d)}</span>
}
