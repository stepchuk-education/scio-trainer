import { DICT, dictWord, inTestsOf, type DictEntry } from './dictionary'
import { MATH_WORDS } from './mathWords'
import type { Pack } from './words'
import type { Word } from './types'

/* Focus on the language of the test (the teacher's decision for a student who finds words hard; Sasha from week 5).
   From week `from` her weekly packs are rebuilt — 3 new words a day (21 a week) + 2 GAP maths words a day (lib/mathWords):
     week 5 — the 15 most useful phrasal verbs of the week's pack + test language;
     week 6 — test language;  week 7 — 9 key “tricky adjectives” (the ones of answer options) + test language;  week 8 — test language.
   Test language: the words of SCIO questions and instructions, the most frequent in real tests first. Words she
   marks “I knew it” do not use up the day: she gets another one. */

export const FOCUS_PER_DAY = 3
const SIZE = FOCUS_PER_DAY * 7

export const PHRASAL_TOP = ['carry out', 'point out', 'turn out', 'come up with', 'look into', 'figure out', 'rule out', 'bring about',
  'account for', 'result in', 'stem from', 'come across', 'take over', 'stand out', 'break down']
export const KEY_ADJ = ['plausible', 'misleading', 'ambiguous', 'credible', 'crucial', 'deliberate', 'feasible', 'adverse', 'excessive']

/** maths words filed under the test language (they come with the GAP maths stream or are too narrow) */
const NOT_TEST = ['vertex', 'expression', 'axis']

const LV: Record<string, number> = { A2: 0, B1: 1, B2: 2, C1: 3, C2: 4 }
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, '').trim()

/** Test-language words in order (most frequent in real tests, then easier first), without maths and words of earlier packs. */
export function testWords(earlier: Word[]): DictEntry[] {
  const had = new Set([...earlier.flatMap((w) => w.en.split(/→|\//).map(norm)), ...PHRASAL_TOP, ...KEY_ADJ, ...NOT_TEST])
  const maths = new Set(MATH_WORDS.map((d) => d.id))
  return DICT.filter((d) => d.layer === 0 && d.topic === 'q' && !maths.has(d.id) && !had.has(norm(d.en)))
    .sort((a, b) => inTestsOf(b.id) - inTestsOf(a.id) || LV[a.level] - LV[b.level])
}

export function focusPacks(packs: Pack[], from: number): Pack[] {
  const earlier = packs.filter((p) => p.week < from).flatMap((p) => p.words)
  const queue = testWords(earlier).map((d) => ({ ...dictWord(d) }))
  const take = (n: number) => queue.splice(0, Math.max(0, n))
  return packs.map((p) => {
    if (p.week < from) return p
    const as = (ws: Word[]) => ws.map((w) => ({ ...w, pack: p.pack }))
    const byEn = (list: string[]) => list.map((en) => p.words.find((w) => norm(w.en) === en)).filter((w): w is Word => !!w)
    let own: Word[] = [], title = 'Test language'
    if (/phrasal/i.test(p.title)) { own = byEn(PHRASAL_TOP); title = 'Phrasal verbs · top 15 + Test language' }
    else if (/adjective/i.test(p.title)) { own = byEn(KEY_ADJ); title = 'Key adjectives + Test language' }
    return { ...p, title, why: 'Words of SCIO questions and instructions: they are in every task', words: [...own, ...as(take(SIZE - own.length))] }
  })
}
