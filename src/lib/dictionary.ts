import { LAYER0 } from '../content/dictionary/layer0'
import { CORE1 } from '../content/dictionary/core1'
import { CORE2 } from '../content/dictionary/core2'
import { CORE3 } from '../content/dictionary/core3'
import inTests from '../content/dictionary/inTests.json'
import type { Word, WordProgress } from './types'
import type { Tests } from './info'

/* The SCIO dictionary: one shared list for both tests. Every entry carries which test(s) it belongs to, its level
   (shown to the student), its layer (what comes first) and a topic. A student sees only the words of her own test(s). */

export type Level = 'A2' | 'B1' | 'B2' | 'C1' | 'C2'
export type Layer = 0 | 1 | 2 | 3
export type Topic = 'q' | 'sci' | 'hlth' | 'env' | 'nat' | 'psy' | 'soc' | 'hist' | 'econ' | 'tech' | 'cult' | 'gen'

export interface DictEntry {
  id: string
  en: string
  pos: string
  level: Level
  tests: { en: boolean; gap: boolean }
  layer: Layer
  topic: Topic
  ua: string
  example: string
  coll: string[]
  confuse: string
  syn: string[]
  ant: string[]
}

export const TOPIC_UA: Record<Topic, string> = {
  q: 'Мова тесту', sci: 'Наука', hlth: 'Здоров’я', env: 'Довкілля', nat: 'Природа', psy: 'Психологія',
  soc: 'Суспільство', hist: 'Історія', econ: 'Праця і гроші', tech: 'Технології', cult: 'Культура', gen: 'Загальне',
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')
const list = (s: string) => s.split(';').map((x) => x.trim()).filter(Boolean)

function parse(src: string, layer: Layer): DictEntry[] {
  return src.split('\n').map((l) => l.trim()).filter((l) => l.includes('|')).map((l) => {
    const [en, pos, level, tests, topic, ua, example, coll, confuse, syn, ant] = l.split('|').map((x) => x.trim())
    return {
      id: `d-${slug(en)}`, en, pos, level: level as Level, tests: { en: tests.includes('e'), gap: tests.includes('g') },
      layer, topic: topic as Topic, ua, example: example ?? '', coll: list(coll ?? ''), confuse: confuse ?? '', syn: list(syn ?? ''), ant: list(ant ?? ''),
    }
  })
}

export const DICT: DictEntry[] = [...parse(LAYER0, 0), ...parse(CORE1, 1), ...parse(CORE2, 1), ...parse(CORE3, 1)]
export const dictById = new Map(DICT.map((d) => [d.id, d]))

/** In how many of the analysed SCIO tests the word came up (0 = added for the topic, not seen yet). */
export const inTestsOf = (id: string) => (inTests as Record<string, number>)[id] ?? 0

/** Words for a student who takes these tests (both when unknown). */
export function dictFor(tests: Tests | null | undefined): DictEntry[] {
  const t = tests ?? 'both'
  return DICT.filter((d) => t === 'both' || (t === 'en' ? d.tests.en : d.tests.gap))
}

const LV: Record<Level, number> = { A2: 0, B1: 1, B2: 2, C1: 3, C2: 4 }

/** Words she has not met yet, in the order they should come: layer → how often SCIO uses it → level. */
export function dictQueue(entries: DictEntry[], map: Map<string, WordProgress>): DictEntry[] {
  return entries.filter((d) => !map.has(d.id)).sort((a, b) => a.layer - b.layer || inTestsOf(b.id) - inTestsOf(a.id) || LV[a.level] - LV[b.level])
}

/** As a card word: the same SRS and card screens as the weekly packs. */
export const dictWord = (d: DictEntry): Word => ({ id: d.id, en: d.en, ua: d.ua, example: d.example, pack: 'scio', level: d.level })

/** The weekly words plus the dictionary words she has already started, so their reviews come with the rest. */
export function withDict(words: Word[], map: Map<string, WordProgress>): Word[] {
  const started = DICT.filter((d) => map.has(d.id)).map(dictWord)
  return started.length ? [...words, ...started] : words
}

/** Four meanings for the “I know it” check: the right one and three of the same part of speech. */
export function meaningOptions(d: DictEntry, rnd: () => number = Math.random): { options: string[]; answer: number } {
  const kind = d.pos.split('/')[0]
  const pool = DICT.filter((x) => x.id !== d.id && x.pos.split('/')[0] === kind && x.ua !== d.ua)
  const picked: string[] = []
  while (picked.length < 3 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0].ua)
  const answer = Math.floor(rnd() * (picked.length + 1))
  const options = [...picked]
  options.splice(answer, 0, d.ua)
  return { options, answer }
}
