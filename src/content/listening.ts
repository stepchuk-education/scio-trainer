import data from './listening.json'
import type { McqItem } from '../lib/items'

/** Listening items (original scripts, audio generated with open-licence TTS voices). */
interface Raw { id: string; week: number; kind: 'long' | 'short'; title: string; lines: [string, string][]; questions: [string, string[], number, string][] }

const label = (lines: [string, string][]) => {
  const order: string[] = []
  for (const [c] of lines) if (!order.includes(c)) order.push(c)
  return (code: string) => (order.length === 1 ? 'Speaker' : `Speaker ${'ABCD'[order.indexOf(code)]}`)
}

/** bump a recording's version when its file is replaced, so phones don't keep the cached one */
const VERSION: Record<string, number> = { 'ls-01': 3 }

export const LISTENING_ITEMS: McqItem[] = (data.items as unknown as Raw[]).flatMap((r) => {
  const name = label(r.lines)
  const audio = { src: `/audio/${r.id}.mp3?v=${VERSION[r.id] ?? 2}`, title: r.title, transcript: r.lines.map(([c, t]) => [name(c), t] as [string, string]) }
  return r.questions.map(([stem, options, answer, explain], qi): McqItem => ({
    id: r.kind === 'long' ? `${r.id}-${qi + 1}` : r.id,
    type: 'en_listening', week: r.week, set: r.kind === 'long' ? r.id : undefined,
    stem, options: options as McqItem['options'], answer: answer as McqItem['answer'], explain, audio,
  }))
})
