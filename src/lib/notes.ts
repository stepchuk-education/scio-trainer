import type { StudentSettings } from './types'
import { saveSettings } from './repo'
import { isTagged, isInfo } from './info'

/* The student's own to-do notes (“ask the teacher about…”). Kept in student_settings.rules after
   her three rules, so they sync between laptop and phone and the teacher sees them — no new table. */

/** t = text · d = done · p = priority (flag) */
export interface Note { id: string; t: string; d: boolean; p?: boolean }
const PREFIX = 'note:'

export const isNote = (x: string) => typeof x === 'string' && x.startsWith(PREFIX)
export function readNotes(s: StudentSettings): Note[] {
  return (s.rules ?? []).filter(isNote).flatMap((x) => { try { return [JSON.parse(x.slice(PREFIX.length)) as Note] } catch { return [] } })
}
export async function writeNotes(s: StudentSettings, notes: Note[]) {
  const rules = (s.rules ?? []).filter((x) => !isTagged(x))
  while (rules.length < 3) rules.push('')
  const info = (s.rules ?? []).filter(isInfo)
  await saveSettings({ ...s, rules: [...rules.slice(0, 3), ...notes.map((n) => PREFIX + JSON.stringify(n)), ...info] })
}
