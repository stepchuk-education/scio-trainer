import { useLiveQuery } from 'dexie-react-hooks'
import { withDict } from '../../../lib/dictionary'
import { db } from '../../../lib/db'
import { shuffle } from '../../../lib/words'
import { wordsOf } from '../../../lib/wordPlan'
import { usePacks } from '../../../lib/hooks'
import { unlockedPacks } from '../../../lib/queue'
import { currentWeek } from '../../../lib/program'
import { isoDay } from '../../../lib/dates'
import type { Word } from '../../../lib/types'
import { readEscaped } from './kit'

/**
 * Words for games: prefer words she has already met (learned / not yet / known),
 * topped up with fresh words from unlocked packs.
 */
export function useGamePool(sid: string, attempt2: string, isOpen?: (week: number) => boolean): Word[] | null {
  const rows = useLiveQuery(() => db.word_progress.where('student_id').equals(sid).toArray(), [sid])
  const custom = useLiveQuery(() => db.custom_words.where('student_id').equals(sid).toArray(), [sid])
  const packs = usePacks(sid)
  if (!rows || !custom) return null
  // dictionary words she has already started play along with the pack words
  const words = withDict(wordsOf(packs, custom), new Map(rows.map((r) => [r.word_id, r])))
  const met = new Set(rows.filter((r) => r.status !== 'new').map((r) => r.word_id))
  const open = new Set<number | 'mine' | 'scio'>([...unlockedPacks(currentWeek(isoDay(), attempt2)?.n ?? null, isOpen), 'mine'])
  const seen = words.filter((w) => met.has(w.id))
  const fresh = words.filter((w) => !met.has(w.id) && open.has(w.pack))
  // words that got away in earlier games come first
  const esc = readEscaped()
  const back = esc.map((id) => words.find((w) => w.id === id)).filter((w): w is Word => !!w).slice(0, 8)
  const skip = new Set(back.map((w) => w.id))
  return [...back, ...shuffle(seen.filter((w) => !skip.has(w.id))), ...shuffle(fresh.filter((w) => !skip.has(w.id)))]
}

/** Short display for a word: for "fulfil → fulfilment" games use the derived word. */
export const target = (w: Word) => (w.en.includes('→') ? w.en.split('→')[1].trim() : w.en)
export const cue = (w: Word) => (w.en.includes('→') ? `${w.ua} (${w.en.split('→')[0].trim()} → ?)` : w.ua)

/** n words for one game: words that got away first, the rest drawn at random from the top of the pool. */
export function pickWords(pool: Word[], n: number, window = 30): Word[] {
  const esc = new Set(readEscaped())
  const back = pool.filter((w) => esc.has(w.id)).slice(0, Math.ceil(n / 2))
  const ids = new Set(back.map((w) => w.id))
  const rest = shuffle(pool.slice(0, window).filter((w) => !ids.has(w.id)))
  return shuffle([...back, ...rest].slice(0, n))
}
