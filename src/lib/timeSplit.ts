/* Where the time went, for the teacher: time matters for reading, words, theory and games;
   for everything else the number of tasks matters more (so “the rest” opens into counts). */

import type { ItemAttempt } from './types'
import { mcqById, statKey } from './items'
import { answerCap } from './norms'
import { cardMinutes, isWorkoutProgress, type ScoreGame, type ScoreLog } from './weekScore'
import { GRAMMAR } from '../content/grammar'
import { typeById } from './taskTypes'
import { isTimeMark, TIME_PREFIX } from './activeTime'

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

/** The old way, from what she did (answers, swipes, games, theory seconds) — used where no active time was measured. */
function estimateSplit(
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
  const th = d.marks.filter((m) => m.last_seen && inR(m.last_seen.slice(0, 10)) && !isTimeMark(m.topic))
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

type SplitData = Parameters<typeof estimateSplit>[0]

/**
 * Time on the platform: the ACTIVE time measured on the learning pages (lib/activeTime), day by day and by kind.
 * For days (or kinds) where nothing was measured — before it existed, or on an old app — the old estimate is used;
 * where both exist, the larger one (the estimate can only miss time, never invent it).
 */
export function timeSplit(d: SplitData, from: string, to: string): TimeSplit {
  const measured = new Map<string, Record<string, number>>()
  for (const m of d.marks) {
    if (!m.topic || !m.topic.startsWith(TIME_PREFIX)) continue
    const [day, kind] = m.topic.slice(TIME_PREFIX.length).split(':')
    if (day < from || day > to) continue
    const r = measured.get(day) ?? {}
    r[kind] = (r[kind] ?? 0) + (m.seconds ?? 0) / 60
    measured.set(day, r)
  }
  if (!measured.size) return estimateSplit(d, from, to)
  const notMeasured = (day: string) => !measured.has(day)
  const rest = estimateSplit({ ...d, attempts: d.attempts.filter((a) => notMeasured(a.day)), workout: d.workout.filter((a) => notMeasured(a.day)), logs: d.logs.filter((l) => notMeasured(l.day)), games: d.games.filter((g) => notMeasured(g.day)), marks: d.marks.filter((m) => !m.last_seen || notMeasured(m.last_seen.slice(0, 10))) }, from, to)
  const out = rest
  for (const [day, r] of measured) {
    const e = estimateSplit(d, day, day)
    const tasksE = e.long.min + e.short.min + e.rest.min
    const tasks = Math.max(tasksE, r.tasks ?? 0)
    const f = tasksE > 0 ? tasks / tasksE : 0
    const words = Math.max(e.words.min, r.words ?? 0), wf = e.words.min > 0 ? words / e.words.min : 0
    const theory = Math.max(e.theory.min, r.theory ?? 0), tf = e.theory.min > 0 ? theory / e.theory.min : 0
    const games = Math.max(e.games.min, r.games ?? 0)
    out.long.min += e.long.min * f; out.long.texts += e.long.texts
    out.short.min += e.short.min * f; out.short.texts += e.short.texts
    out.rest.min += tasksE > 0 ? e.rest.min * f : tasks
    for (const c of e.rest.counts) { const x = out.rest.counts.find((y) => y.label === c.label); if (x) x.n += c.n; else out.rest.counts.push({ ...c }) }
    out.words.min += words
    out.words.cards += e.words.min > 0 ? e.words.cards * wf : words; out.words.workout += e.words.workout * wf; out.words.builder += e.words.builder * wf
    out.theory.min += theory
    out.theory.secrets += e.theory.secrets * tf; out.theory.other += e.theory.min > 0 ? e.theory.other * tf : theory
    out.games.min += games; out.games.n += e.games.n
  }
  out.total = out.long.min + out.short.min + out.rest.min + out.words.min + out.theory.min + out.games.min
  out.rest.counts.sort((a, b) => b.n - a.n)
  return out
}
