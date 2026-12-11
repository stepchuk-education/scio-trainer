import { GRAMMAR } from '../content/grammar'
import { GAP_ITEMS } from '../content/gap'
import { WF_ITEMS, type WfItem } from '../content/wordFormation'
import { ENGLISH_GAP_ITEMS } from '../content/englishGaps'
import { ENGLISH_READING_ITEMS, RETIRED_SHORT_ITEMS } from '../content/englishReading'
import { LISTENING_ITEMS } from '../content/listening'
import { GAP_ITEMS_2, type Chart, type Grid } from '../content/gap2'
import { SEALED_GAP_MOCK } from '../content/gapMock'
import { SEALED_EN_MOCK, SEALED_EN_MOCK_WF, MK1_RETIRED_SHORT } from '../content/enMock1'
import { TRAPS } from '../content/traps'
import { autoTraps } from './autoTraps'
import { SEALED_EN_MOCK_2, SEALED_EN_MOCK_2_WF, MK2_RETIRED_SHORT } from '../content/enMock2'
import { SEALED_GAP_MOCK_2 } from '../content/gapMock2'
import { GAP_ITEMS_3 } from '../content/gap3'

/** A 4-option multiple-choice item (SCIO format: one correct answer). */
export interface McqItem {
  id: string
  /** task type id (see taskTypes.ts) or 'grammar' */
  type: string
  topic?: string
  week: number
  stem: string
  options: [string, string, string, string]
  answer: 0 | 1 | 2 | 3
  explain: string
  /** optional text shown next to the question; `parts` are labelled A–D */
  passage?: { title?: string; text?: string; parts?: string[] }
  /** items sharing one text are practised together */
  set?: string
  /** gap number inside a gap text (highlighted in the passage) */
  gap?: number
  /** listening: recording + transcript (shown after answering) */
  audio?: { src: string; title: string; transcript: [string, string][] }
  /** GAP synonym + antonym: second choice (E–H); scored only if both are right */
  pair?: { options: [string, string, string, string]; answer: 0 | 1 | 2 | 3 }
  /** GAP graphs & tables */
  chart?: Chart
  /** GAP logic puzzles: scratch grid */
  grid?: Grid
  /** reserved for the in-app mock test: never shown in drills */
  sealed?: boolean
  /** Reading & Listening: the trap each option carries (content/traps.ts); null for the right answer */
  traps?: (string | null)[]
}

export { SEALED_GAP_MOCK, SEALED_GAP_MOCK_2, SEALED_EN_MOCK, SEALED_EN_MOCK_WF, SEALED_EN_MOCK_2, SEALED_EN_MOCK_2_WF }

/** Non-grammar MCQ content (all task types). */
const TYPE_ITEMS: McqItem[] = [...LISTENING_ITEMS, ...GAP_ITEMS, ...GAP_ITEMS_2, ...GAP_ITEMS_3, ...ENGLISH_GAP_ITEMS, ...ENGLISH_READING_ITEMS]

/* Traps (content/traps.ts): tag every option and replace the too-easy ones.
   The tags were written against the options as the student sees them, i.e. AFTER the shuffle below. */
function applyTraps(item: McqItem) {
  const e = TRAPS[item.id]
  if (!e) return
  const t = e.t.split(' ')
  for (const [L, txt] of Object.entries(e.o ?? {})) { const j = 'ABCD'.indexOf(L); if (j >= 0 && j !== item.answer && txt) item.options[j] = txt }
  item.traps = t.map((x) => (x === '-' ? null : x))
}

/* Options are written with the key mostly in one place; shuffle them once, deterministically by id,
   so the correct letter is spread evenly (same order on every device). Fixed-order types are skipped. */
const FIXED_ORDER = new Set(['gap_odd_part', 'gap_sufficiency', 'gap_compare', 'gap_maths', 'gap_word_problems', 'gap_graphs'])
function seeded(id: string) {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619) }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000 }
}
export function shuffleOptions(item: McqItem): McqItem {
  // fixed-order types, and “Which two … I–IV” combinations (kept in natural order as in the test)
  // Reading 2 in the real format (sc-…) keeps its order: combinations “none / only 2 / 1 and 3” follow the test
  if (FIXED_ORDER.has(item.type) || item.stem.startsWith('Which two') || /(^|-)sc-/.test(item.id)) return item
  const rnd = seeded(item.id)
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  item.options = order.map((k) => item.options[k]) as McqItem['options']
  item.answer = order.indexOf(item.answer) as McqItem['answer']
  if (item.pair) {
    const o2 = [0, 1, 2, 3]
    for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o2[i], o2[j]] = [o2[j], o2[i]] }
    item.pair = { options: o2.map((k) => item.pair!.options[k]) as McqItem['options'], answer: o2.indexOf(item.pair.answer) as McqItem['answer'] }
  }
  return item
}
for (const g of GRAMMAR) g.items.forEach(shuffleOptions)
TYPE_ITEMS.forEach(shuffleOptions)
// retired items: not practised any more, only looked up for old answers (same shuffle as before)
RETIRED_SHORT_ITEMS.forEach(shuffleOptions)
const RETIRED: McqItem[] = [...RETIRED_SHORT_ITEMS, ...MK1_RETIRED_SHORT, ...MK2_RETIRED_SHORT]
TYPE_ITEMS.forEach(applyTraps)
SEALED_EN_MOCK.forEach(applyTraps)
SEALED_EN_MOCK_2.forEach(applyTraps)
// Use of English and GAP: automatic first-pass tags (lib/autoTraps) where no hand-made ones exist
const autoTag = (i: McqItem) => { if (!i.traps) { const t = autoTraps(i); if (t) i.traps = t } }
for (const g of GRAMMAR) g.items.forEach(autoTag)
;[...TYPE_ITEMS, ...SEALED_EN_MOCK, ...SEALED_EN_MOCK_2, ...SEALED_GAP_MOCK, ...SEALED_GAP_MOCK_2].forEach(autoTag)

/** Task types that open later than their first items, to follow the program (skill of the week). */
export const TYPE_OPEN: Record<string, number> = {}
for (const i of TYPE_ITEMS) if (TYPE_OPEN[i.type]) i.week = Math.max(i.week, TYPE_OPEN[i.type])

export const MCQ_ITEMS: McqItem[] = [...GRAMMAR.flatMap((g) => g.items), ...TYPE_ITEMS]

let mcqIndex = new Map([...RETIRED, ...MCQ_ITEMS, ...SEALED_GAP_MOCK, ...SEALED_GAP_MOCK_2, ...SEALED_EN_MOCK, ...SEALED_EN_MOCK_2].map((i) => [i.id, i]))
let wfIndex = new Map([...WF_ITEMS, ...SEALED_EN_MOCK_WF, ...SEALED_EN_MOCK_2_WF].map((i) => [i.id, i]))

/* ———————— Teacher edits (content_overrides) applied over the built-in content ———————— */

export interface Override {
  item_id: string
  kind: 'mcq' | 'wf'
  /** full item data (edited or new) */
  data: Record<string, unknown>
  hidden: boolean
  is_new: boolean
  updated_at: string
}

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))
const BASE_WF = WF_ITEMS.map(clone)
const BASE_GRAMMAR = GRAMMAR.map((g) => g.items.map(clone))
const BASE_TYPES = TYPE_ITEMS.map(clone)
const BASE_SEALED = SEALED_GAP_MOCK.map(clone)
let ALL_WF: WfItem[] = WF_ITEMS
let ALL_MCQ: McqItem[] | null = null
let OVERRIDES = new Map<string, Override>()
let version = 0
const listeners = new Set<() => void>()

export function applyOverrides(list: Override[]) {
  OVERRIDES = new Map(list.map((o) => [o.item_id, o]))
  const hidden = new Set(list.filter((o) => o.hidden).map((o) => o.item_id))
  const patch = <T extends { id: string }>(base: T[]): T[] =>
    base.map((b) => { const o = OVERRIDES.get(b.id); return o && !o.is_new && Object.keys(o.data).length ? { ...clone(b), ...(o.data as Partial<T>), id: b.id } : clone(b) })
  const added = (kind: 'mcq' | 'wf') => list.filter((o) => o.is_new && o.kind === kind).map((o) => ({ ...o.data, id: o.item_id }))
  const visible = <T extends { id: string }>(xs: T[]) => xs.filter((x) => !hidden.has(x.id))

  const wf = [...patch(BASE_WF), ...(added('wf') as unknown as WfItem[])]
  ALL_WF = wf
  WF_ITEMS.splice(0, WF_ITEMS.length, ...visible(wf))

  const newMcq = added('mcq') as unknown as McqItem[]
  const all: McqItem[] = []
  GRAMMAR.forEach((g, k) => {
    const items = [...patch(BASE_GRAMMAR[k]), ...newMcq.filter((i) => i.type === 'grammar' && i.topic === g.id)]
    all.push(...items)
    g.items.splice(0, g.items.length, ...visible(items))
  })
  const types = [...patch(BASE_TYPES), ...newMcq.filter((i) => i.type !== 'grammar')]
  all.push(...types)
  TYPE_ITEMS.splice(0, TYPE_ITEMS.length, ...visible(types))
  const sealed = patch(BASE_SEALED)
  SEALED_GAP_MOCK.splice(0, SEALED_GAP_MOCK.length, ...sealed)
  ALL_MCQ = [...all, ...sealed]
  MCQ_ITEMS.splice(0, MCQ_ITEMS.length, ...visible(all))

  mcqIndex = new Map([...RETIRED, ...all, ...sealed, ...SEALED_GAP_MOCK_2, ...SEALED_EN_MOCK, ...SEALED_EN_MOCK_2].map((i) => [i.id, i]))
  wfIndex = new Map([...wf, ...SEALED_EN_MOCK_WF, ...SEALED_EN_MOCK_2_WF].map((i) => [i.id, i]))
  version++
  listeners.forEach((l) => l())
}

export const contentVersion = () => version
export const onContentChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const overrideOf = (id: string) => OVERRIDES.get(id)
/** Everything, including hidden items — for the editor. */
export const editorItems = () => ({ wf: ALL_WF, mcq: ALL_MCQ ?? [...MCQ_ITEMS, ...SEALED_GAP_MOCK] })
export const baseWf = (id: string) => BASE_WF.find((w) => w.id === id)
export const baseMcq = (id: string) => [...BASE_GRAMMAR.flat(), ...BASE_TYPES, ...BASE_SEALED].find((m) => m.id === id)

export const mcqById = (id: string) => mcqIndex.get(id)
export const wfById = (id: string): WfItem | undefined => wfIndex.get(id)
export const mcqByType = (type: string) => MCQ_ITEMS.filter((i) => i.type === type)
export const mcqByTopic = (topic: string) => MCQ_ITEMS.filter((i) => i.topic === topic)

/** Task-type key used for accuracy stats. */
export function statKey(itemId: string): string {
  const w = wfById(itemId)
  if (w) return 'en_word_formation'
  const m = mcqById(itemId)
  if (!m) return 'other'
  return m.type === 'grammar' ? `grammar:${m.topic}` : m.type
}

export const LETTERS = ['A', 'B', 'C', 'D'] as const

/** Task types that have content, in test order. */
export const typesWithItems = () => [...new Set(MCQ_ITEMS.filter((i) => i.type !== 'grammar').map((i) => i.type))]

/** Items that can become growth points: the practice bank plus mock-test items she has answered. */
export const reviewMcq = (): McqItem[] => [...MCQ_ITEMS, ...SEALED_GAP_MOCK, ...SEALED_GAP_MOCK_2, ...SEALED_EN_MOCK, ...SEALED_EN_MOCK_2]
export const reviewWf = (): WfItem[] => [...WF_ITEMS, ...SEALED_EN_MOCK_WF, ...SEALED_EN_MOCK_2_WF]
