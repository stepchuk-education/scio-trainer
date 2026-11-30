import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../lib/db'
import { allWords, shuffle } from '../../../lib/words'
import { unlockedPacks } from '../../../lib/queue'
import { currentWeek } from '../../../lib/program'
import { isoDay } from '../../../lib/dates'
import type { Word } from '../../../lib/types'

/**
 * Words for games: prefer words she has already met (learned / not yet / known),
 * topped up with fresh words from unlocked packs.
 */
export function useGamePool(sid: string, attempt2: string, isOpen?: (week: number) => boolean): Word[] | null {
  const rows = useLiveQuery(() => db.word_progress.where('student_id').equals(sid).toArray(), [sid])
  const custom = useLiveQuery(() => db.custom_words.where('student_id').equals(sid).toArray(), [sid])
  if (!rows || !custom) return null
  const words = allWords(custom)
  const met = new Set(rows.filter((r) => r.status !== 'new').map((r) => r.word_id))
  const open = new Set<number | 'mine'>([...unlockedPacks(currentWeek(isoDay(), attempt2)?.n ?? null, isOpen), 'mine'])
  const seen = words.filter((w) => met.has(w.id))
  const fresh = words.filter((w) => !met.has(w.id) && open.has(w.pack))
  return [...shuffle(seen), ...shuffle(fresh)]
}

/** Short display for a word: for "fulfil → fulfilment" games use the derived word. */
export const target = (w: Word) => (w.en.includes('→') ? w.en.split('→')[1].trim() : w.en)
export const cue = (w: Word) => (w.en.includes('→') ? `${w.ua} (${w.en.split('→')[0].trim()} → ?)` : w.ua)
