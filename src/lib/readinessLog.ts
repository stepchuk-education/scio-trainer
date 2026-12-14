import { supabase } from './supabase'

/* Once a day the readiness number (lib/readiness → preparation) is saved to the cloud,
   so the parents' report shows the same figure the student sees. Best effort: offline → skip. */
const sent = new Map<string, number>()

export function logReadiness(studentId: string, total: number) {
  if (!supabase || !studentId || !(total > 0)) return
  const value = Math.round(total * 1000) / 10
  if (sent.get(studentId) === value) return
  sent.set(studentId, value)
  supabase.rpc('save_readiness', { p_student: studentId, p_value: value }).then(
    ({ error }) => { if (error) sent.delete(studentId) },
    () => sent.delete(studentId),
  )
}
