/**
 * Answer keys for the official SCIO PDFs: only the letters / words, no test text.
 * Source: SCIO's own published versions (download.scio.cz) mark the correct option in bold and print the
 * word-formation answers in the sentences — the keys below are read from there (checked by hand).
 * Status 'review' until the teacher confirms them after the first students.
 */
/** mcq: one letter per question from 1 (GAP 7–9: two letters, synonym + antonym, e.g. 'AF'); wf: English 53–60 */
export interface OfficialKey { mcq: string[] | string; wf: string[]; status: 'review' | 'confirmed' }

export const OFFICIAL_KEYS: Record<string, OfficialKey> = {
  // March 2026: 1–52 multiple choice, 53–60 word formation
  AJ_NSZ_2025_2026_T5: {
    mcq: 'CCCACB' + 'BADDBC' + 'BDADBAAADBC' + 'ABBD' + 'CCDDABCA' + 'BACCAABD' + 'BCCDAABCB',
    wf: ['RELIEF', 'THEORETICALLY', 'PERMISSION', 'UNEASY', 'CONSEQUENCE', 'DIVERSIFY', 'SHARPENED', 'DISTINCTIVE'],
    status: 'review',
  },
  // April 2026
  AJ_NSZ_2025_2026_T6_6: {
    mcq: 'ADBCDC' + 'AACDDC' + 'BCBACBDCBCB' + 'ABAD' + 'BBDADCDA' + 'ADCCAAAB' + 'CDADBBCBC',
    wf: ['LOOSEN', 'SATISFACTION', 'FRIGHTENED', 'TREATMENTS', 'EFFORTLESSLY', 'UNSTEADILY', 'VERSATILITY', 'RENEGOTIATE'],
    status: 'review',
  },
  // GAP — the full test scio.sk offers (correct options are circled in SCIO's published version)
  'GAP-T5-2024': {
    mcq: [...'CDCABC', 'AF', 'CE', 'BH', ...'CCCCACCCBBADDAADBBCCAACBDABBAABBBCCBCCBDDCCCC'],
    wf: [],
    status: 'review',
  },
}

/** The right answer for question n (1–60), or null if the test has no key. */
export function keyOf(testId: string, n: number): string | null {
  const k = OFFICIAL_KEYS[testId]
  if (!k) return null
  const mcq = typeof k.mcq === 'string' ? [...k.mcq] : k.mcq
  return n <= mcq.length ? mcq[n - 1] ?? null : k.wf[n - mcq.length - 1] ?? null
}

/** Is the answer right? Word formation: case and spaces do not matter. */
export function isRight(testId: string, n: number, answer: string): boolean | null {
  const k = keyOf(testId, n)
  if (k == null) return null
  return answer.replace(/\s+/g, '').toUpperCase() === k
}

/** Answers saved in the result note (so the teacher can compare them with the key): “ans:C,C,…”. */
export const packAnswers = (nums: number[], answers: Record<number, string>) => 'ans:' + nums.map((n) => `${n}=${(answers[n] ?? '').replace(/\s+/g, '').toUpperCase()}`).join(',')
export function unpackAnswers(note: string): Record<number, string> | null {
  const m = /ans:([^·]+)/.exec(note)
  if (!m) return null
  const out: Record<number, string> = {}
  for (const p of m[1].trim().split(',')) { const [n, v] = p.split('='); if (n) out[Number(n)] = v ?? '' }
  return out
}
