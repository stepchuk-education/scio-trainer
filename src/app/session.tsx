import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { startSync, setReadOnly } from '../lib/sync'
import { refreshOverrides } from '../lib/content'
import type { Profile, Role } from '../lib/types'

interface Ctx {
  cloud: boolean
  loading: boolean
  /** user opened a password-reset link and must set a new password */
  recovery: boolean
  setNewPassword: (pw: string) => Promise<void>
  session: Session | null
  profile: Profile | null
  /** local mode only: preview the other role */
  setLocalRole: (r: Role) => void
  updateName: (name: string) => Promise<void>
  /** re-read the profile from the server (e.g. to see whether the teacher has approved the account) */
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

export const SessionCtx = createContext<Ctx | null>(null)
export const useSession = () => {
  const c = useContext(SessionCtx)
  if (!c) throw new Error('no session')
  return c
}

const LOCAL_KEY = 'scio.localProfile'
function localProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '')
    if (p?.id) return p
  } catch { /* first run */ }
  return { id: 'local', name: '', role: 'student' }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(supabase ? null : localProfile())
  const [loading, setLoading] = useState(!!supabase)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
      if (!s) { setProfile(null); setLoading(false) }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const [tick, setTick] = useState(0)
  const refreshProfile = async () => { setTick((t) => t + 1) }
  useEffect(() => {
    if (!supabase || !session) return
    let cancelled = false
    ;(async () => {
      // '*' so that `status` comes along once SQL 005 has been run (and nothing breaks before that)
      const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      if (cancelled) return
      // offline start: fall back to cached profile
      const cached = localStorage.getItem('scio.profile.' + session.user.id)
      const p: Profile | null = data ? { id: data.id, name: data.name, role: data.role, status: data.status, email: session.user.email } : cached ? JSON.parse(cached) : null
      if (error && !p) console.warn(error)
      if (p) localStorage.setItem('scio.profile.' + session.user.id, JSON.stringify(p))
      setProfile(p ?? { id: session.user.id, name: '', role: 'student', email: session.user.email })
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [session, tick])

  useEffect(() => {
    setReadOnly(profile?.role === 'teacher')
    if (profile) void refreshOverrides()
    if (profile?.role === 'student') startSync(profile.id)
  }, [profile?.id, profile?.role])

  const setLocalRole = (role: Role) => {
    if (supabase || !profile) return
    const p = { ...profile, role }
    localStorage.setItem(LOCAL_KEY, JSON.stringify(p))
    setProfile(p)
  }

  const updateName = async (name: string) => {
    if (!profile) return
    const p = { ...profile, name }
    if (supabase) {
      const { error } = await supabase.from('profiles').update({ name }).eq('id', profile.id)
      if (error) throw error
      localStorage.setItem('scio.profile.' + profile.id, JSON.stringify(p))
    } else localStorage.setItem(LOCAL_KEY, JSON.stringify(p))
    setProfile(p)
  }

  const setNewPassword = async (password: string) => {
    const { error } = await supabase!.auth.updateUser({ password })
    if (error) throw error
    setRecovery(false)
  }

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut()
  }

  return (
    <SessionCtx.Provider value={{ cloud: !!supabase, loading, recovery, setNewPassword, session, profile, setLocalRole, updateName, refreshProfile, signOut }}>
      {children}
    </SessionCtx.Provider>
  )
}

/** The teacher's “view as the student”: the same screens with the student's id and role. Nothing is saved
    (writes are off for a teacher), and everything inside reads this student's data on the device. */
export function PreviewSession({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const noop = async () => {}
  const value: Ctx = {
    cloud: !!supabase, loading: false, recovery: false, setNewPassword: noop, session: null,
    profile: { id, name, role: 'student' }, setLocalRole: () => {}, updateName: noop, refreshProfile: noop, signOut: noop,
  }
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>
}
