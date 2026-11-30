import { GRAMMAR } from '../content/grammar'
import { GAP_ITEMS } from '../content/gap'
import { WF_ITEMS, type WfItem } from '../content/wordFormation'

/** A 4-option multiple-choice item (Scio format: one correct answer). */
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
}

export const MCQ_ITEMS: McqItem[] = [...GRAMMAR.flatMap((g) => g.items), ...GAP_ITEMS]

let mcqIndex = new Map(MCQ_ITEMS.map((i) => [i.id, i]))
let wfIndex = new Map(WF_ITEMS.map((i) => [i.id, i]))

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
const BASE_GAP = GAP_ITEMS.map(clone)
let ALL_WF: WfItem[] = WF_ITEMS
let ALL_MCQ: McqItem[] = MCQ_ITEMS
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
  const gap = [...patch(BASE_GAP), ...newMcq.filter((i) => i.type !== 'grammar')]
  all.push(...gap)
  GAP_ITEMS.splice(0, GAP_ITEMS.length, ...visible(gap))
  ALL_MCQ = all
  MCQ_ITEMS.splice(0, MCQ_ITEMS.length, ...visible(all))

  mcqIndex = new Map(all.map((i) => [i.id, i]))
  wfIndex = new Map(wf.map((i) => [i.id, i]))
  version++
  listeners.forEach((l) => l())
}

export const contentVersion = () => version
export const onContentChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const overrideOf = (id: string) => OVERRIDES.get(id)
/** Everything, including hidden items — for the editor. */
export const editorItems = () => ({ wf: ALL_WF, mcq: ALL_MCQ })
export const baseWf = (id: string) => BASE_WF.find((w) => w.id === id)
export const baseMcq = (id: string) => [...BASE_GRAMMAR.flat(), ...BASE_GAP].find((m) => m.id === id)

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
