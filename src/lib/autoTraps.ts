/* Automatic first-pass trap tags for Use of English and GAP items (content/traps.ts holds the hand-made ones,
   which always win). The kind of a wrong option is read from how the options look:
   all prepositions → Preposition; connectors → Connector + form; forms of one verb → tense / passive / pattern;
   words that look alike → Lookalike; light verbs (make / do / take…) → Collocation; otherwise → Near meaning.
   GAP: by task type (compare → Hidden assumption / Panic D, sufficiency → Solve vs decide …). */

import type { McqItem } from './items'

/* ---------- reading / listening: word-for-word trap ---------- */

const STOP = new Set('the a an of to in on at for and or but is are was were be been it its this that these those with as by from he she they we you i his her their our my your not no do does did have has had will would can could should may might there what which who when where how than then so very about into out up more most some any all just also only'.split(' '))
const content = (s: string) => new Set(s.toLowerCase().replace(/[^a-z' ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)))
function sourceText(m: McqItem): string {
  if (m.audio) return m.audio.transcript.map(([, t]) => t).join(' ')
  return [m.passage?.text ?? '', ...(m.passage?.parts ?? [])].join(' ')
}
/** The chosen wrong option repeats words of the text, the right one does not: she matched words, not meaning. */
export function wordTrap(m: McqItem, chosen: number): boolean {
  const src = content(sourceText(m))
  if (!src.size) return false
  const hit = (o: string) => [...content(o)].filter((w) => src.has(w)).length
  const c = hit(m.options[chosen] ?? ''), r = hit(m.options[m.answer])
  return c >= 2 && c > r
}


const set = (s: string) => new Set(s.split('|'))
const PREP = set('in|on|at|to|for|of|with|by|from|about|into|onto|over|under|through|during|until|since|throughout|within|without|against|among|between|towards|upon|off|out|up|down|across|beyond|besides|except|like|as|per|via|past|around|behind|beside')
const CONN = set('however|although|though|even though|despite|in spite of|because|because of|due to|owing to|so|so that|in order to|whereas|while|whilst|therefore|thus|hence|moreover|furthermore|nevertheless|nonetheless|unless|in case|provided|providing|as long as|since|as|as well as|for instance|for example|instead|otherwise|whether|if|if not|even if|yet|but|and|or|meanwhile|accordingly|consequently|apart from|except for|regardless|regardless of|rather than|such as|in addition|on the other hand|as a result')
const LIGHT = set('make|do|take|have|get|give|set|put|pull|keep|pay|hold|come|go|run|bring|catch|break|raise|draw|strike')
const AUX = /\b(am|is|are|was|were|be|been|being|has|have|had|having|will|would|shall|should|can|could|may|might|must|do|does|did|not|n’t|n't|to|never|always|just|already|yet|still|ever)\b/gi
const PASSIVE = /\b(be|been|being|is|are|was|were|am|get|got)\s+(\w+ed|\w+en|built|made|done|told|given|taken|written|known|shown|seen|found|held|kept|sold|sent|paid|caught|brought|thought|bought|taught|left|lost|won|put|set|cut|hit|run|read)\b/i
const RELQ = set('who|whom|whose|which|that|what|where|when|why|how|much|many|most|more|less|least|few|little|fewer|very|far|too|enough|so|such|any|some|no|none|neither|either|each|every|both|all')

const norm = (o: string) => o.toLowerCase().replace(/[’']/g, "'").replace(/[.,!?]/g, '').trim()
const words = (o: string) => norm(o).split(/\s+/).filter(Boolean)
const core = (o: string) => norm(o).replace(AUX, ' ').replace(/\s+/g, ' ').trim()
const TIME = /\b(yesterday|last|ago|since|for|by the time|already|yet|now|tomorrow|next|ever|never|just|recently|at the moment|currently|every|usually|when|while)\b/i
const stem = (w: string) => (w.length > 5 ? w.replace(/(ing|ed|en)$/, '') : w.length > 3 ? w.replace(/(ed|es|s)$/, '') : w).slice(0, 4)

function uoeTag(o: string, right: string, all: string[], stemText: string): string {
  const w = words(o), r = words(right)
  if (/closest in meaning|closest to the meaning/i.test(stemText)) return 'nr'
  if (all.every((x) => words(x).length === 1 && PREP.has(norm(x)))) return 'pr'
  if (all.every((x) => CONN.has(norm(x)))) return 'cf'
  if (all.every((x) => RELQ.has(norm(x)) || words(x).every((y) => RELQ.has(y)))) return 'gf'
  // phrasal verbs: same verb, different particle → particle; different verb, same particle → meaning
  if (w.length === 2 && r.length === 2 && PREP.has(w[1]) && PREP.has(r[1])) return w[0] === r[0] ? 'pr' : 'nr'
  // forms of the same verb: passive vs active, -ing / to-, tense
  const sameLemma = stem(core(o).split(' ').pop() ?? '') === stem(core(right).split(' ').pop() ?? '') && core(right) !== ''
  if (sameLemma || all.every((x) => stem(core(x).split(' ').pop() ?? '') === stem(core(right).split(' ').pop() ?? ''))) {
    if (PASSIVE.test(o) !== PASSIVE.test(right)) return 'ap'
    if (/\bto\b/.test(norm(o)) !== /\bto\b/.test(norm(right)) || /ing\b/.test(norm(o)) !== /ing\b/.test(norm(right))) return 'vp'
    if (w.length === 1 && r.length === 1) return TIME.test(stemText) ? 'tm' : 'gf' // watch / watched + last night; waked / woke
    return 'tm'
  }
  if (w.length === 1 && r.length === 1) {
    if (LIGHT.has(w[0]) && LIGHT.has(r[0])) return 'co'
    if (RELQ.has(w[0]) && RELQ.has(r[0])) return 'gf'
    // look-alike: same beginning or very similar spelling
    if (w[0].slice(0, 3) === r[0].slice(0, 3) || (w[0].slice(0, 2) === r[0].slice(0, 2) && Math.abs(w[0].length - r[0].length) <= 2)) return 'lk'
  }
  if (w.length > 1 && r.length > 1 && w[0] !== r[0] && w.slice(1).join(' ') === r.slice(1).join(' ')) return LIGHT.has(w[0]) ? 'co' : 'nr'
  return 'nr'
}

const EXTREME = /\b(only|all|always|never|every|completely|entirely|none|no one|nobody|totally|certainly|must|impossible|cannot|can't|solely|exclusively|whole|any)\b/i

function gapTag(item: McqItem, k: number): string {
  const t = item.type
  const o = item.options[k]
  if (t === 'gap_compare') return item.answer === 3 ? 'ha' : k === 3 ? 'pd' : 'ha'
  if (t === 'gap_sufficiency') return 'sd'
  if (t === 'gap_graphs') return /%|per ?cent|percentage/i.test(item.stem) ? 'pa' : 'ln'
  if (t === 'gap_maths' || t === 'gap_word_problems') return /%|per ?cent/i.test(item.stem) ? 'pb' : /average|mean/i.test(item.stem) ? 'av' : /at least|at most|minimum|maximum|more than|fewer than/i.test(item.stem) ? 'bd' : 'cs'
  if (t === 'gap_logic') return 'wq'
  if (t === 'gap_analogies') return 'wl'
  if (t === 'gap_syn_ant') return 'ec'
  if (t === 'gap_sentence_completion') return 'ht'
  if (t === 'gap_odd_part') return 'lo'
  if (t === 'gap_short_texts' || t === 'gap_long_text') return EXTREME.test(o) ? 'ex' : wordTrap(item, k) ? 'ec' : 'nm'
  return 'nm'
}

const UOE_TYPES = new Set(['grammar', 'en_gap_text', 'en_sentence_gap'])
export const autoTaggable = (item: McqItem) => UOE_TYPES.has(item.type) || item.type.startsWith('gap_')

/** Trap tags for the four options (null for the key), or null if this item is not auto-tagged. */
export function autoTraps(item: McqItem): (string | null)[] | null {
  if (!autoTaggable(item)) return null
  if (item.type.startsWith('gap_')) return item.options.map((_, k) => (k === item.answer ? null : gapTag(item, k)))
  return item.options.map((o, k) => (k === item.answer ? null : uoeTag(o, item.options[item.answer], item.options, item.stem)))
}
