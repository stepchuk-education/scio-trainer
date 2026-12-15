/* Where the time went, for the teacher: time matters for reading, words, theory and games;
   for everything else the number of tasks matters more (so “the rest” opens into counts). */

import type { ItemAttempt } from './types'
import { mcqById, statKey } from './items'
import { answerCap } from './norms'
import { cardMinutes, isWorkoutProgress, type ScoreGame, type ScoreLog } from './weekScore'
import { GRAMMAR } from '../content/grammar'
import { typeById } from './taskTypes'

const LONG = new Set(['en_long_text', 'gap_long_text'])
const SHORT = new Set(['en_short_texts', 'gap_short_texts'])

export interface TimeSplit {
  total: number
  long: { min: number; texts: number }
  short: { min: number; texts: number }
  words: { min: number; cards: number; workout: number; builder: number }
  theory: { min: number; secrets: number; other: number }
  games: { min: number; n: number }
  rest: { min: number; counts: Array<{ label: string; n: number }> }
}

export function timeSplit(
  d: { attempts: ItemAttempt[]; workout: ItemAttempt[]; logs: ScoreLog[]; games: Array<ScoreGame & { game?: string }>; marks: Array<{ topic?: string; last_seen?: string | null; seconds?: number | null }> },
  from: string, to: string,
): TimeSplit {
  const inR = (day: string) => day >= from && day <= to
  const at = d.attempts.filter((a) => inR(a.day))

  // reading: one text = its questions on one day; the drill records the time from the start, so the longest is the text's time
  const reading = (kinds: Set<string>) => {
    const sets = new Map<string, number>()
    let singles = 0, nSingles = 0
    for (const a of at) {
      const k = statKey(a.item_id)
      if (!kinds.has(k)) continue
      const m = mcqById(a.item_id)
      if (m?.set) { const key = `${m.set}|${a.day}`; sets.set(key, Math.max(sets.get(key) ?? 0, Math.min((a.time_ms || 0) / 60_000, 40))) }
      else { singles += Math.min((a.time_ms || 60_000) / 60_000, 8); nSingles++ }
    }
    return { min: [...sets.values()].reduce((x, y) => x + y, 0) + singles, texts: sets.size + nSingles }
  }
  const long = reading(LONG), short = reading(SHORT)

  // words: cards (gaps between swipes), the word workout (its saved time), Word builder
  const lg = d.logs.filter((l) => inR(l.day))
  const cards = [...new Set(lg.map((l) => l.day))].reduce((m, day) => m + cardMinutes(lg.filter((l) => l.day === day)), 0)
  const workout = d.workout.filter((m) => inR(m.day) && isWorkoutProgress(m.item_id)).reduce((m, x) => m + Math.min((x.time_ms || 0) / 60_000, 20), 0)
  const gm = d.games.filter((g) => inR(g.day))
  const gmin = (g: ScoreGame) => Math.min(10, (g.duration_s || 180) / 60)
  const builder = gm.filter((g) => g.game === 'builder').reduce((m, g) => m + gmin(g), 0)
  const games = gm.filter((g) => g.game !== 'builder')

  // theory and secrets: measured active seconds
  const th = d.marks.filter((m) => m.last_seen && inR(m.last_seen.slice(0, 10)))
  const tmin = (m: { seconds?: number | null }) => (m.seconds ? Math.min(m.seconds / 60, 25) : 5)
  const secrets = th.filter((m) => m.topic?.startsWith('secret:')).reduce((s, m) => s + tmin(m), 0)
  const other = th.filter((m) => !m.topic?.startsWith('secret:')).reduce((s, m) => s + tmin(m), 0)

  // the rest: counted in tasks
  const rest = at.filter((a) => { const k = statKey(a.item_id); return !LONG.has(k) && !SHORT.has(k) && !a.item_id.startsWith('ww:') })
  const counts = new Map<string, number>()
  for (const a of rest) { const l = a.item_id.startsWith('pdf:') ? 'Офіційні тести SCIO' : restLabel(statKey(a.item_id)); counts.set(l, (counts.get(l) ?? 0) + 1) }
  const restMin = rest.reduce((m, a) => m + Math.min((a.time_ms || 60_000) / 60_000, a.item_id.startsWith('pdf:') ? 90 : answerCap(statKey(a.item_id))), 0)

  const w = { min: cards + workout + builder, cards, workout, builder }
  const t = { min: secrets + other, secrets, other }
  const g = { min: games.reduce((m, x) => m + gmin(x), 0), n: games.length }
  return {
    total: long.min + short.min + w.min + t.min + g.min + restMin,
    long, short, words: w, theory: t, games: g,
    rest: { min: restMin, counts: [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([label, n]) => ({ label, n })) },
  }
}

function restLabel(k: string): string {
  if (k.startsWith('grammar:')) return 'Граматика'
  if (k === 'en_listening') return 'Аудіювання'
  if (k === 'en_word_formation') return 'Словотвір'
  if (k === 'en_gap_text') return 'Тексти з пропусками'
  if (k === 'en_sentence_gap') return 'Пропуск у реченні'
  if (k.startsWith('gap_')) return `GAP · ${typeById(k)?.ua ?? k}`
  return GRAMMAR.find((g) => g.id === k)?.title ?? 'Інше'
}
