import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { isoDay } from './dates'

/* The teacher's own list settings — order, pinned students, her flags per student — kept in teacher_prefs (SQL 009),
   so they are the same on the phone and the laptop. A copy stays on the device (works offline / before SQL 009). */

export type FlagKey = 'call' | 'check' | 'done' | 'praise'
export const FLAGS: Array<{ k: FlagKey; icon: string; ua: string }> = [
  { k: 'call', icon: '📞', ua: 'Зв’язатися' },
  { k: 'check', icon: '🔍', ua: 'Перевірити роботу' },
  { k: 'done', icon: '✅', ua: 'Опрацьовано' },
  { k: 'praise', icon: '⭐', ua: 'Похвалити' },
]

export interface TeacherPrefs {
  pinned: string[]
  order: string[]
  /** student id → flag → the day it was set */
  flags: Record<string, Partial<Record<FlagKey, string>>>
}
const EMPTY: TeacherPrefs = { pinned: [], order: [], flags: {} }

export function useTeacherPrefs(tid: string) {
  const key = `scio.teacherPrefs.${tid}`
  const [prefs, setPrefs] = useState<TeacherPrefs>(() => {
    try {
      const old = JSON.parse(localStorage.getItem(`scio.teacherOrder.${tid}`) ?? 'null') // earlier device-only order
      return { ...EMPTY, ...(old ?? {}), ...JSON.parse(localStorage.getItem(key) ?? '{}') }
    } catch { return EMPTY }
  })
  const [synced, setSynced] = useState<boolean | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // load from the server once (the server copy wins: it is the one shared by all devices)
  useEffect(() => {
    if (!supabase) return
    void supabase.from('teacher_prefs').select('prefs').eq('teacher_id', tid).maybeSingle().then(({ data, error }) => {
      if (error) { setSynced(false); return }
      setSynced(true)
      if (data?.prefs && Object.keys(data.prefs).length) {
        const p = { ...EMPTY, ...(data.prefs as Partial<TeacherPrefs>) }
        setPrefs(p); localStorage.setItem(key, JSON.stringify(p))
      }
    })
  }, [tid, key])

  const save = useCallback((p: TeacherPrefs) => {
    setPrefs(p)
    localStorage.setItem(key, JSON.stringify(p))
    if (!supabase) return
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      void supabase!.from('teacher_prefs').upsert({ teacher_id: tid, prefs: p, updated_at: new Date().toISOString() }).then(({ error }) => setSynced(!error))
    }, 500)
  }, [tid, key])

  const toggleFlag = (sid: string, f: FlagKey) => {
    const cur = { ...(prefs.flags[sid] ?? {}) }
    if (cur[f]) delete cur[f]; else cur[f] = isoDay()
    save({ ...prefs, flags: { ...prefs.flags, [sid]: cur } })
  }
  return { prefs, save, toggleFlag, synced }
}
