import levels from '../content/packLevels.json'
import { dictById, type Topic } from './dictionary'
import { PACKS } from './words'
import type { Word } from './types'

/* What a word is for, the same on the card, in the lists and for the teacher:
   its level (CEFR), its test (English / GAP) and its theme — e.g. “B2 · English · Power verbs”, “B1 · GAP · Maths”. */

export const TOPIC_EN: Record<Topic, string> = {
  q: 'Test language', math: 'Maths', sci: 'Science', hlth: 'Health', env: 'Environment', nat: 'Nature', psy: 'Psychology',
  soc: 'Society', hist: 'History', econ: 'Work & money', tech: 'Technology', cult: 'Culture', gen: 'General',
}

export interface WordTag { level?: string; test?: 'English' | 'GAP' | 'English + GAP'; topic?: string }

const packTitle = new Map(PACKS.map((p) => [p.pack, p.title]))

export function wordTag(w: Pick<Word, 'id' | 'pack' | 'level'>): WordTag {
  if (w.pack === 'mine') return {}
  const d = dictById.get(w.id)
  if (d) {
    const test = d.topic === 'math' || (d.tests.gap && !d.tests.en) ? 'GAP' : d.tests.en && !d.tests.gap ? 'English' : 'English + GAP'
    return { level: d.level, test, topic: TOPIC_EN[d.topic] }
  }
  const m = /^p(\d+)-/.exec(w.id)
  if (m) return { level: w.level ?? (levels as Record<string, string>)[w.id], test: 'English', topic: packTitle.get(Number(m[1])) }
  return { level: w.level }
}
