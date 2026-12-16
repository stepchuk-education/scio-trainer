import { supabase } from './supabase'
import type { ParentSnapshot } from './parentReport'

/* The parents' report shows what the platform shows (lib/parentReport): saved to the cloud whenever the student
   or her teacher opens the platform. Best effort: offline → skip. */
const sent = new Map<string, string>()

export function saveReportSnapshot(studentId: string, readiness: number, snap: ParentSnapshot) {
  if (!supabase || !studentId || !(readiness > 0)) return
  const value = Math.round(readiness * 1000) / 10
  const key = value + JSON.stringify(snap)
  if (sent.get(studentId) === key) return
  sent.set(studentId, key)
  supabase.rpc('save_report_snapshot', { p_student: studentId, p_readiness: value, p_summary: snap }).then(
    ({ error }) => { if (error) sent.delete(studentId) },
    () => sent.delete(studentId),
  )
}
