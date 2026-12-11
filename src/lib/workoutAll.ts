import { WORKOUT, type WorkoutEntry, type WPos } from '../content/workout'
import { DICT, type DictEntry } from './dictionary'

/* Workout entries for the words of the base: the card's own example sentence with the word taken out.
   Pack words keep their hand-written entries (content/workout.ts). */

const POS: Record<string, WPos> = { v: 'verb', n: 'noun', adj: 'adjective', adv: 'adverb', conj: 'linker', prep: 'linker', phr: 'phrase' }
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function gapFromExample(d: DictEntry): WorkoutEntry | null {
  if (!d.example) return null
  const parts = d.en.replace(/\(.*?\)/g, '').replace('…', ' ').trim().split(/\s+/)
  const stem = (w: string) => (w.length > 4 ? esc(w.slice(0, Math.max(4, w.length - 2))) + '\\w*' : esc(w) + '\\w*')
  const re = new RegExp(`\\b${parts.map(stem).join('\\s+(?:\\w+\\s+)?')}`, 'i')
  const m = d.example.match(re)
  if (!m) return null
  const pos = d.en.includes(' ') && d.pos.startsWith('v') ? 'phrasal verb' : POS[d.pos.split('/')[0]] ?? 'phrase'
  return { pos, gap: d.example.replace(m[0], '___'), ans: m[0] }
}

export const WORKOUT_ALL: Record<string, WorkoutEntry> = { ...WORKOUT }
for (const d of DICT) { if (!WORKOUT_ALL[d.id]) { const e = gapFromExample(d); if (e) WORKOUT_ALL[d.id] = e } }
