import type { Word, WordProgress } from './types'
import { PACKS } from './words'
import { isDueReview } from './srs'

export type QueueSet = 'today' | 'pack' | 'review' | 'mine' | 'weak' | 'fix'

export interface QueueItem { word: Word; kind: 'new' | 'again' | 'review' }

/** Packs open for learning: up to the current program week (pack 1 before the program starts), or by a custom rule. */
export function unlockedPacks(weekN: number | null, isOpen?: (week: number) => boolean): number[] {
  const n = Math.max(1, weekN ?? 1)
  return PACKS.filter((p) => (isOpen ? isOpen(p.week) : p.week <= n)).map((p) => p.pack)
}

function kindOf(p: WordProgress | undefined, today: string): QueueItem['kind'] | null {
  const st = p?.status ?? 'new'
  if (st === 'known') return null
  if (st === 'learned') return isDueReview(p, today) ? 'review' : null
  if (st === 'not_yet') return 'again'
  return 'new'
}

export function buildQueue(opts: {
  set: QueueSet
  words: Word[]
  map: Map<string, WordProgress>
  today: string
  pack?: number
  weekN: number | null
  newLeftToday: number
  isOpen?: (week: number) => boolean
  /** set 'fix': the words to pull up (“not yet”, forgotten, failed in the workout) */
  ids?: Set<string>
}): QueueItem[] {
  const { set, words, map, today } = opts
  if (set === 'fix') {
    // “Підтягнути”: learned again in three rounds, no daily limit
    return words.filter((w) => opts.ids?.has(w.id) && map.get(w.id)?.status !== 'known').map((w) => ({ word: w, kind: 'new' as const }))
  }
  if (set === 'pack' || set === 'mine') {
    const pool = words.filter((w) => (set === 'mine' ? w.pack === 'mine' : w.pack === opts.pack))
    const items = pool.flatMap((w) => {
      const k = kindOf(map.get(w.id), today)
      return k ? [{ word: w, kind: k }] : []
    })
    // a pack gives only today's portion of new words; her own words are not limited
    const fresh = items.filter((i) => i.kind === 'new')
    return [...items.filter((i) => i.kind === 'review'), ...items.filter((i) => i.kind === 'again'), ...(set === 'mine' ? fresh : fresh.slice(0, Math.max(0, opts.newLeftToday)))]
  }
  if (set === 'weak') {
    // finish a pack: the words still “not yet” (and any not opened), learned now in three rounds — no daily limit
    return words
      .filter((w) => w.pack === opts.pack && ['not_yet', 'new'].includes(map.get(w.id)?.status ?? 'new'))
      .sort((a, b) => (map.get(a.id)?.status === 'not_yet' ? -1 : 0) - (map.get(b.id)?.status === 'not_yet' ? -1 : 0))
      .map((w) => ({ word: w, kind: 'new' as const }))
  }
  if (set === 'review') {
    // practise everything already learned in the chosen pack (or all), regardless of due date
    return words
      .filter((w) => map.get(w.id)?.status === 'learned' && (opts.pack == null || w.pack === opts.pack))
      .map((w) => ({ word: w, kind: 'review' as const }))
  }
  // today: due reviews + "not yet" due + fresh words up to today's goal
  const reviews: QueueItem[] = []
  const again: QueueItem[] = []
  const fresh: QueueItem[] = []
  const open = new Set<number | 'mine' | 'scio'>([...unlockedPacks(opts.weekN, opts.isOpen), 'mine'])
  for (const w of words) {
    const p = map.get(w.id)
    const k = kindOf(p, today)
    if (k === 'review') reviews.push({ word: w, kind: k })
    else if (k === 'again' && (!p?.due || p.due <= today)) again.push({ word: w, kind: k })
    else if (k === 'new' && open.has(w.pack)) fresh.push({ word: w, kind: k })
  }
  // own words first among new ones — she added them for a reason
  fresh.sort((a, b) => (a.word.pack === 'mine' ? -1 : 0) - (b.word.pack === 'mine' ? -1 : 0))
  return [...reviews, ...again, ...fresh.slice(0, Math.max(0, opts.newLeftToday))]
}
