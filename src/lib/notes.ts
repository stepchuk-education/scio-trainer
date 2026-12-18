import type { StudentSettings } from './types'
import { saveSettings, saveSettingsAsTeacher } from './repo'
import { isTagged, isInfo } from './info'

/* The student's own to-do notes (“ask the teacher about…”). Kept in student_settings.rules after
   her three rules, so they sync between laptop and phone and the teacher sees them — no new table. */

/** t = text · d = done · p = priority (flag) · by = 't' when the teacher closed it (she can reopen it) · from = 't' a note the teacher wrote for her */
export interface Note { id: string; t: string; d: boolean; p?: boolean; by?: 't'; from?: 't' }
const PREFIX = 'note:'

export const isNote = (x: string) => typeof x === 'string' && x.startsWith(PREFIX)
export function readNotes(s: StudentSettings): Note[] {
  return (s.rules ?? []).filter(isNote).flatMap((x) => { try { return [JSON.parse(x.slice(PREFIX.length)) as Note] } catch { return [] } })
}
function withNotes(s: StudentSettings, notes: Note[]): StudentSettings {
  const rules = (s.rules ?? []).filter((x) => !isTagged(x))
  while (rules.length < 3) rules.push('')
  // the other tagged entries (questionnaire, the teacher's lesson marks and to-do moves) stay as they are
  const others = (s.rules ?? []).filter((x) => isTagged(x) && !isNote(x))
  return { ...s, rules: [...rules.slice(0, 3), ...notes.map((n) => PREFIX + JSON.stringify(n)), ...others] }
}
export async function writeNotes(s: StudentSettings, notes: Note[]) {
  await saveSettings(withNotes(s, notes))
}
/** The teacher closes (or reopens) a student's note — e.g. the question was answered in a lesson. */
export async function writeNotesAsTeacher(s: StudentSettings, notes: Note[]) {
  await saveSettingsAsTeacher(withNotes(s, notes))
}
