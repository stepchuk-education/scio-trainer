import { useActiveTimeTracker } from '../lib/activeTime'
import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import Pending from '../pages/student/Pending'
import { OnboardingGate } from '../pages/student/Onboarding'
import FloatNav from '../ui/FloatNav'
import { NavLink, useLocation } from 'react-router-dom'
import { useSyncState } from '../lib/hooks'
import { useSession } from './session'
import DictCatcher from '../ui/DictCatcher'
import { SidebarDoodles } from '../ui/Ink'
import { GuideModal } from '../ui/Guide'
import { applyUpdate, useUpdate } from '../lib/update'

const STUDENT_NAV: Array<{ to: string; label: string; icon: string; short?: string; desktopOnly?: boolean; mobileOnly?: boolean }> = [
  { to: '/', label: 'Today', icon: '◐' },
  { to: '/words', label: 'Words', icon: '▤' },
  { to: '/play', label: 'Play', icon: '▶' },
  { to: '/train', label: 'Library', icon: '◆' },
  { to: '/guide', label: 'How it works', short: 'Guide', icon: '?', mobileOnly: true },
]
const TEACHER_NAV: Array<{ to: string; label: string; icon: string; short?: string; desktopOnly?: boolean; mobileOnly?: boolean }> = [
  { to: '/', label: 'Students', icon: '◐' },
  { to: '/train', label: 'Library', icon: '◆' },
  { to: '/words', label: 'Words', icon: '▤' },
  { to: '/play', label: 'Play', icon: '▶' },
  { to: '/content', label: 'Content', icon: '✎' },
  { to: '/settings', label: 'Settings', icon: '⚙' },
]
const TEACHER_PAGES = /^\/($|s\/|settings|content)/

export default function Layout({ role, children }: { role: 'student' | 'teacher'; children: ReactNode }) {
  const nav = role === 'student' ? STUDENT_NAV : TEACHER_NAV
  const loc = useLocation()
  const { profile } = useSession()
  const [guide, setGuide] = useState(() => role === 'student' && !localStorage.getItem('scio.guideSeen'))
  const closeGuide = () => { localStorage.setItem('scio.guideSeen', '1'); setGuide(false) }
  const requests = usePendingCount(role === 'teacher' && profile?.role === 'teacher')
  // a new page opens at its top (the list of students was left scrolled down — the student's page opened mid-way);
  // a link to a block (#notes, #missed…) scrolls there itself
  useEffect(() => { if (!loc.hash) window.scrollTo(0, 0) }, [loc.pathname]) // eslint-disable-line react-hooks/exhaustive-deps
  // the student's active time on learning pages (lib/activeTime) — not in the teacher's “view as student”
  useActiveTimeTracker(role === 'student' && profile?.role === 'student' ? profile.id : null)
  if (role === 'student' && profile?.role === 'student' && (profile.status === 'pending' || profile.status === 'blocked')) {
    return <><OnboardingGate /><Pending /></>
  }
  const focus = loc.pathname === '/study' || loc.pathname === '/workout' || loc.pathname.startsWith('/play/') || /^\/train\/(wf-exam|wf|bet|clock|mix|mock|pdf|builder|sorter|drill|item|top10|review\/go|grammar\/[^/]+\/practice)/.test(loc.pathname)

  return (
    <div className="min-h-screen md:flex">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col overflow-hidden border-r border-line p-6 md:flex">
        <SidebarDoodles />
        <NavLink to="/" className="relative h-display text-3xl">SCIO<span className="text-orange">.</span></NavLink>
        <div className="eyebrow relative mt-1">{role === 'student' ? 'by ABROAD' : 'Teacher · ABROAD'}</div>
        <nav className="relative mt-10 flex flex-col gap-1">
          {nav.filter((n) => !n.mobileOnly).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'}
              className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold transition-colors ${isActive ? (role === 'student' && n.to === '/' ? 'bg-orange text-ink' : 'bg-fg text-bg') : role === 'student' && n.to === '/' ? 'text-accent hover:bg-grey-200 dark:hover:bg-ink-800' : 'hover:bg-grey-200 dark:hover:bg-ink-800'}`}>
              {role === 'student' && n.to === '/' ? <span className="flex items-center justify-between">{n.label}<span className="h-2 w-2 rounded-full bg-orange" /></span>
                : role === 'teacher' && n.to === '/' && requests > 0 ? <span className="flex items-center justify-between">{n.label}<span className="rounded-full bg-orange px-1.5 text-[10px] font-black text-ink">{requests}</span></span> : n.label}
            </NavLink>
          ))}
          {role === 'student' && (
            <NavLink to="/rules" className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold ${isActive ? 'bg-fg text-bg' : 'hover:bg-grey-200 dark:hover:bg-ink-800'}`}>Rules</NavLink>
          )}
          {role === 'student' && (
            <NavLink to="/settings" className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold ${isActive ? 'bg-fg text-bg' : 'hover:bg-grey-200 dark:hover:bg-ink-800'}`}>Settings</NavLink>
          )}
          {role === 'student' && (
            <NavLink to="/guide" className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-bold ${isActive ? 'bg-fg text-bg' : 'text-muted hover:bg-grey-200 dark:hover:bg-ink-800'}`}>? How it works</NavLink>
          )}
        </nav>
        <div className="relative mt-auto self-start rounded-full bg-bg px-3 py-1.5"><SyncBadge /></div>
      </aside>

      <UpdateBanner />

      {/* mobile top bar */}
      {!focus && (
        <div className="safe-top flex items-center justify-between px-5 pt-4 md:hidden">
          <NavLink to="/" className="h-display text-2xl">SCIO<span className="text-orange">.</span></NavLink>
          <div className="flex items-center gap-3">
            <SyncBadge compact />
            {role === 'student' && <NavLink to="/settings" aria-label="Settings" className="text-xl">⚙</NavLink>}
          </div>
        </div>
      )}

      <main className={`mx-auto w-full min-w-0 max-w-6xl flex-1 overflow-x-clip px-5 md:px-10 ${focus ? 'pt-4 pb-6 md:py-8' : 'pt-4 pb-28 md:py-10'}`}>
        {role === 'teacher' && !TEACHER_PAGES.test(loc.pathname) && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-matcha-100 px-4 py-2 text-sm font-semibold text-ink">
            <span>👁 Перегляд як учень: усе працює, але відповіді не зберігаються.</span>
            <span className="flex gap-3"><NavLink to="/today" className="underline">Екран «Today»</NavLink><NavLink to="/" className="underline">← Students</NavLink></span>
          </div>
        )}
        {children}
        {!focus && (
          <footer className="mt-16 max-w-2xl text-[10px] leading-relaxed text-muted opacity-70" lang="uk">
            Бета-версія: платформа в розробці й постійно оновлюється. Формат завдань — за зразком тестів SCIO; це не офіційний продукт SCIO.
            Приклади, пояснення та методика — © школа ABROAD · Анастасія Степчук.
          </footer>
        )}
      </main>
      {role === 'student' && profile && <DictCatcher sid={profile.id} />}
      {role === 'student' && <OnboardingGate />}
      {role === 'teacher' && TEACHER_PAGES.test(loc.pathname) && <FloatNav />}
      {guide && !focus && <GuideModal onClose={closeGuide} />}

      {/* mobile tab bar */}
      {!focus && (
        <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 backdrop-blur md:hidden">
          <div className="flex">
            {nav.filter((n) => !n.desktopOnly).map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'}
                className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-bold ${isActive ? 'text-fg' : 'text-muted'}`}>
                {({ isActive }) => (<>
                  <span className={`relative grid h-8 w-12 place-items-center rounded-full text-lg ${isActive ? (n.to === '/' && role === 'student' ? 'bg-orange text-ink' : 'bg-fg text-bg') : n.to === '/' && role === 'student' ? 'bg-orange-100 text-orange-700' : ''}`}>{n.icon}{role === 'teacher' && n.to === '/' && requests > 0 && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-orange px-1 text-[9px] font-black text-ink">{requests}</span>}</span>
                  {n.short ?? n.label}
                </>)}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}

function SyncBadge({ compact = false }: { compact?: boolean }) {
  const { cloud, profile } = useSession()
  const s = useSyncState()
  if (profile?.role === 'teacher') return null
  const map = {
    local: { dot: 'bg-grey-300', text: 'Local mode' },
    idle: { dot: 'bg-matcha', text: s.pending && s.missing.length ? 'Synced · saved on device' : s.pending ? `${s.pending} to sync` : 'Synced' },
    syncing: { dot: 'bg-orange animate-pulse', text: 'Syncing…' },
    offline: { dot: 'bg-grey-300', text: s.pending ? `Offline · ${s.pending} saved` : 'Offline' },
    error: { dot: 'bg-orange-700', text: 'Sync paused' },
  } as const
  const m = map[cloud ? s.state : 'local']
  return (
    <span title={s.lastError || m.text} className="inline-flex items-center gap-2 text-xs font-bold text-muted">
      <span className={`h-2 w-2 rounded-full ${m.dot}`} />
      {!compact && m.text}
    </span>
  )
}

/** Teacher: how many new sign-ups wait for approval (checked on load and every few minutes). */
function usePendingCount(on: boolean) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!on || !supabase) return
    let alive = true
    const check = async () => {
      const { data, error } = await supabase!.rpc('pending_students')
      if (alive && !error) setN((data as Array<{ status: string }>).filter((r) => r.status === 'pending').length)
    }
    void check()
    const t = setInterval(() => void check(), 180_000)
    return () => { alive = false; clearInterval(t) }
  }, [on])
  return n
}

/** A new version is ready: one tap to switch (shown on every page, students and the teacher). */
function UpdateBanner() {
  const { needRefresh } = useUpdate()
  if (!needRefresh) return null
  return (
    <div className="safe-top fixed inset-x-0 top-0 z-[80] flex justify-center p-2" role="status">
      <div className="pop flex items-center gap-3 rounded-full bg-orange px-4 py-2 text-sm font-bold text-ink shadow-xl" lang="uk">
        <span>✨ Є нова версія застосунку</span>
        <button onClick={applyUpdate} className="rounded-full bg-ink px-3 py-1 text-xs font-black text-orange">Оновити</button>
      </div>
    </div>
  )
}
