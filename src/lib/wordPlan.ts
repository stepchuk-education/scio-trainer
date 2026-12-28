import { PACKS, customToWord, type Pack } from './words'
import { DICT, dictWord, packTwin, type DictEntry, type Level } from './dictionary'
import { readInfo, type Tests } from './info'
import levels from '../content/packLevels.json'
import { everLearned } from './stats'
import { focusPacks } from './wordFocus'
import type { CustomWord, StudentSettings, Word, WordProgress } from './types'

/* Two word plans.
   v1 — the fixed packs Sasha started with (pack 1 = word formation pairs; 30–35 words each). Kept as they are.
   v2 — for new students: themed packs built from the word base. Pack 1 is the language of the test; word formation
        is not a pack (it is a topic of Use of English). A pack is a pool ordered from easier to harder words:
        she learns `goal` new words, words she already knows drop out after a check, and harder words come next. */

export type WordPlan = 'v1' | 'v2'

/** Students who filled in the questionnaire before the v2 plan existed keep v1; the teacher can switch it. */
const V2_FROM = '2026-12-11'
export function wordPlan(s: StudentSettings | null | undefined): WordPlan {
  const i = s ? readInfo(s) : null
  if (i?.wordPlan) return i.wordPlan
  return i?.at && i.at.slice(0, 10) >= V2_FROM ? 'v2' : 'v1'
}

export const PACK_GOAL = 35
const LV: Record<string, number> = { A2: 0, B1: 1, B2: 2, C1: 3, C2: 4 }
const levelOf = (id: string) => (levels as Record<string, string>)[id] ?? 'B2'

const LINKERS = new Set(['therefore', 'thus', 'hence', 'moreover', 'nevertheless', 'consequently', 'similarly', 'conversely', 'accordingly', 'whereas',
  'in contrast', 'in accordance with', 'vice versa', 'contrary to', 'due to', 'owing to', 'in spite of', 'despite', 'given that', 'provided that', 'regardless',
  'unless', 'except', 'either … or', 'neither … nor', 'respectively'])
const has = (d: DictEntry, p: string) => d.pos.split('/').includes(p)

/** Which v2 pack a word of the base belongs to (0 = reserve, used when the week's pack runs out). */
export function packOfEntry(d: DictEntry): number {
  if (LINKERS.has(d.en)) return 2
  if (d.layer === 0) return d.tests.gap && !d.tests.en && d.topic === 'q' && /n|adj/.test(d.pos) && !['assumption', 'valid', 'weaken', 'strengthen'].includes(d.en) ? 6 : 1
  if (has(d, 'v') && d.en.includes(' ')) return 5
  if (has(d, 'v')) return 4
  if (has(d, 'adj') && (d.topic === 'psy' || d.topic === 'soc')) return 3
  if (has(d, 'adj')) return 7
  if (d.topic === 'sci') return 6
  if (['env', 'nat', 'hist', 'soc', 'hlth'].includes(d.topic)) return 8
  if (has(d, 'adv')) return 2
  return 0
}

const V2_META: Array<Pick<Pack, 'pack' | 'title' | 'why'>> = [
  { pack: 1, title: 'Test language', why: 'Words of SCIO questions and instructions' },
  { pack: 2, title: 'Linkers & logic', why: 'Connectors: the gap texts and GAP logic' },
  { pack: 3, title: 'People & attitudes', why: 'Tone, attitude, character: GAP synonyms' },
  { pack: 4, title: 'Power verbs', why: 'The verbs SCIO loves in gap texts' },
  { pack: 5, title: 'Phrasal verbs', why: 'Q44–52: short, fast, worth it' },
  { pack: 6, title: 'Trends & research', why: 'Graphs, numbers, studies' },
  { pack: 7, title: 'Tricky adjectives', why: '“Closest in meaning” in reading' },
  { pack: 8, title: 'World & nature', why: 'Topics of listening & reading' },
]

/** A base word that is already one of the v1 words used in v2 (packs 2–8): not added twice. */
const V1_IN_V2 = new Set(PACKS.filter((p) => p.pack > 1).flatMap((p) => p.words.map((w) => w.id)))
const inV2Packs = (d: DictEntry) => { const t = packTwin(d); return !!t && V1_IN_V2.has(t) }

const fits = (tests: Tests) => (d: DictEntry) => tests === 'both' || (tests === 'en' ? d.tests.en : d.tests.gap)

/** The v2 packs for a student of these tests: v1 words of the same theme + the base, easier first. */
export function packsV2(tests: Tests = 'both'): Pack[] {
  return V2_META.map((m) => {
    const v1 = m.pack === 1 ? [] : PACKS.find((p) => p.pack === m.pack)?.words ?? []
    const fromV1: Word[] = v1.map((w) => ({ ...w, pack: m.pack, level: levelOf(w.id) }))
    const fromBase: Word[] = DICT.filter((d) => packOfEntry(d) === m.pack && fits(tests)(d) && !inV2Packs(d))
      .map((d) => ({ ...dictWord(d), pack: m.pack }))
    const words = [...fromV1, ...fromBase].sort((a, b) => LV[a.level ?? 'B2'] - LV[b.level ?? 'B2'])
    const v1meta = PACKS.find((p) => p.pack === m.pack)!
    return { ...m, week: v1meta.week, weekLabel: v1meta.weekLabel, words, goal: PACK_GOAL }
  })
}

const cache = new Map<string, Pack[]>()
const focusCache = new Map<number, Pack[]>()
const focusCached = (base: Pack[], from: number) => { if (!focusCache.has(from)) focusCache.set(from, focusPacks(base, from)); return focusCache.get(from)! }
/** The packs of a student's plan. */
export function packsFor(plan: WordPlan, tests: Tests = 'both'): Pack[] {
  if (plan === 'v1') return PACKS
  const k = `v2-${tests}`
  if (!cache.has(k)) cache.set(k, packsV2(tests))
  return cache.get(k)!
}

export function planOf(s: StudentSettings | null | undefined): { plan: WordPlan; tests: Tests; packs: Pack[] } {
  const plan = wordPlan(s)
  const tests = (s ? readInfo(s)?.tests : null) ?? 'both'
  const focus = (s ? readInfo(s)?.wordFocus : undefined) ?? null
  const base = packsFor(plan, tests)
  return { plan, tests, packs: focus && plan === 'v1' ? focusCached(base, focus) : base }
}

/** All words of a student: her plan's packs + her own words. */
export function wordsOf(packs: Pack[], custom: CustomWord[]): Word[] {
  return [...packs.flatMap((p) => p.words), ...custom.filter((c) => !c.deleted).map(customToWord)]
}

/** Progress of a pack. v1: known + learned of all its words. v2: words learned (not the ones she already knew),
    up to a week at her pace (5 a day → 35); the pack is done when the goal is reached or no new words are left. */
export function packProgress(p: Pack, map: Map<string, WordProgress>, perDay = 5): { done: number; target: number; finished: boolean } {
  const st = (id: string) => map.get(id)?.status ?? 'new'
  if (!p.goal) {
    const done = p.words.filter((w) => everLearned(map.get(w.id))).length
    return { done, target: p.words.length, finished: done >= p.words.length }
  }
  const learned = p.words.filter((w) => map.get(w.id)?.status !== 'known' && everLearned(map.get(w.id))).length
  const fresh = p.words.filter((w) => st(w.id) === 'new').length
  const goal = perDay * 7 // a week at her pace
  const finished = learned >= goal || fresh === 0
  return { done: finished ? goal : learned, target: goal, finished }
}

export { everLearned }

/** The words of a pack the week's workout trains: v1 — all; v2 — the ones she met (learned or still learning). */
export function workoutWords(p: Pack, map: Map<string, WordProgress>): Word[] {
  if (!p.goal) return p.words
  return p.words.filter((w) => ['learned', 'not_yet'].includes(map.get(w.id)?.status ?? 'new'))
}

export type { Level }
