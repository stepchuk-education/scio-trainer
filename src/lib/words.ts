import packsRaw from '../content/words.json'
import type { Word, CustomWord } from './types'

export interface Pack { pack: number; title: string; why: string; weekLabel: string; week: number; words: Word[]; /** v2 packs: how many new words to learn out of the pool */ goal?: number }

export const PACKS: Pack[] = (packsRaw as Array<Omit<Pack, 'words'> & { words: Array<Omit<Word, 'pack'>> }>).map((p) => ({
  ...p,
  words: p.words.map((w) => ({ ...w, pack: p.pack })),
}))

export const BASE_WORDS: Word[] = PACKS.flatMap((p) => p.words)
export const BASE_COUNT = BASE_WORDS.length

export const customToWord = (c: CustomWord): Word => ({ id: `c-${c.id}`, en: c.en, ua: c.ua, example: c.example, pack: 'mine' })

export function allWords(custom: CustomWord[]): Word[] {
  return [...BASE_WORDS, ...custom.filter((c) => !c.deleted).map(customToWord)]
}

/** Lenient answer check for typing games: case, spaces, punctuation, "a/the", alternatives split by "/" or ",". */
export function normalize(s: string): string {
  return s.toLowerCase().replace(/[’']/g, "'").replace(/\(.*?\)/g, ' ').replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ').trim()
}

export function acceptedAnswers(en: string): string[] {
  // "fulfil → fulfilment": the target is the derived word
  const target = en.includes('→') ? en.split('→')[1] : en
  const parts = target.split(/[/,;]| or /).map(normalize).filter(Boolean)
  const full = normalize(target)
  const out = new Set([full, ...parts])
  // en/us spelling twins
  for (const p of [...out]) {
    if (p.includes('ise')) out.add(p.replace(/ise/g, 'ize'))
    if (p.includes('ize')) out.add(p.replace(/ize/g, 'ise'))
  }
  return [...out]
}

export function checkTyped(input: string, en: string): boolean {
  const n = normalize(input)
  if (!n) return false
  return acceptedAnswers(en).includes(n)
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** [start, end) of each word in a phrase, so letter slots can be grouped per word. */
export function wordRanges(text: string): Array<[number, number]> {
  const out: Array<[number, number]> = []
  let start = -1
  for (let k = 0; k <= text.length; k++) {
    const sp = k === text.length || text[k] === ' '
    if (!sp && start < 0) start = k
    if (sp && start >= 0) { out.push([start, k]); start = -1 }
  }
  return out
}
