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

const mcqIndex = new Map(MCQ_ITEMS.map((i) => [i.id, i]))
const wfIndex = new Map(WF_ITEMS.map((i) => [i.id, i]))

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
