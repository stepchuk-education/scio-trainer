import { supabase } from './supabase'
import type { weekSummary } from './summary'

/* The parents' report shows what the platform shows: the readiness number (lib/readiness → preparation)
   and the week in short (lib/summary, 'parent' wording). They are saved to the cloud whenever the student
   or her teacher opens the platform. Best effort: offline → skip. */
const sent = new Map<string, string>()

export function saveReportSnapshot(studentId: string, readiness: number, summary: ReturnType<typeof weekSummary>) {
  if (!supabase || !studentId || !(readiness > 0)) return
  const value = Math.round(readiness * 1000) / 10
  const s = { good: summary.good, work: summary.work, emptyGood: summary.emptyGood, emptyWork: summary.emptyWork }
  const key = value + JSON.stringify(s)
  if (sent.get(studentId) === key) return
  sent.set(studentId, key)
  supabase.rpc('save_report_snapshot', { p_student: studentId, p_readiness: value, p_summary: s }).then(
    ({ error }) => { if (error) sent.delete(studentId) },
    () => sent.delete(studentId),
  )
}
