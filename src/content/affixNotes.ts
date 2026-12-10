/* One-line notes on what an affix means — shown after the suffix puzzle in the word workout.
   Ukrainian parallels only where they really match. Longest match wins. */

export const AFFIX_NOTES: Array<[string, string]> = [
  ['-ation', 'дія або її результат · як укр. -ація: information → інформація'],
  ['-tion', 'дія або її результат · як укр. -ція: action → акція'],
  ['-sion', 'дія або її результат · permit → permission (дозвіл)'],
  ['-ion', 'дія або її результат · emit → emission (викид)'],
  ['-ment', 'результат дії · agree → agreement (згода)'],
  ['-ness', 'якість зі слова-ознаки · kind → kindness (доброта)'],
  ['-ity', 'якість · як укр. -ість: diversity → різноманітність'],
  ['-ance', 'стан або дія · resemble → resemblance (схожість)'],
  ['-ence', 'стан або дія · confident → confidence'],
  ['-ive', 'прикметник «схильний до…» · persuade → persuasive'],
  ['-ous', 'прикметник «повний чогось» · danger → dangerous'],
  ['-able', 'прикметник «можна …» · rely → reliable (на кого можна покластися)'],
  ['-ible', 'прикметник «можна …» · flex → flexible'],
  ['-ical', 'прикметник «пов’язаний з…» · theory → theoretical'],
  ['-al', 'прикметник «пов’язаний з…» · nature → natural'],
  ['-ful', 'прикметник «повний» · care → careful'],
  ['-less', 'прикметник «без» · flaw → flawless (без вад)'],
  ['-ly', 'прислівник «як?» · eager → eagerly (з нетерпінням)'],
  ['-en', 'дієслово «робити таким» · sharp → sharpen (робити гострим)'],
  ['-ise', 'дієслово «робити» · modern → modernise'],
  ['-ize', 'дієслово «робити» · modern → modernize'],
  ['-ify', 'дієслово «робити» · simple → simplify'],
  ['-ing', 'прикметник «який робить» · threaten → threatening (загрозливий)'],
  ['-ed', 'прикметник стану · perturb → perturbed (стурбований)'],
  ['-ant', 'прикметник · hesitate → hesitant (нерішучий)'],
  ['-ent', 'прикметник · neglect → negligent'],
  ['-ic', 'прикметник · charisma → charismatic'],
  ['-ary', 'прикметник · moment → momentary'],
  ['-er', 'той, хто робить · observe → observer'],
  ['-or', 'той, хто робить · negotiate → negotiator'],
  ['-ure', 'іменник · fail → failure'],
  ['dis-', 'протилежне значення · satisfied → dissatisfied'],
  ['un-', 'заперечення «не-» · easy → uneasy'],
  ['in-', 'заперечення «не-» · tolerant → intolerant'],
  ['im-', 'заперечення «не-» (перед p, b, m) · penetrable → impenetrable'],
  ['il-', 'заперечення «не-» (перед l) · legal → illegal'],
  ['ir-', 'заперечення «не-» (перед r) · regular → irregular'],
  ['de-', 'зняти, навпаки · cipher → decipher (розшифрувати)'],
]

export function affixNote(piece: string): string | null {
  const p = piece.toLowerCase()
  const isPrefix = p.endsWith('-')
  const hit = AFFIX_NOTES.filter(([a]) => (isPrefix ? a === p : a.startsWith('-') && p.endsWith(a.slice(1)))).sort((x, y) => y[0].length - x[0].length)[0]
  return hit ? hit[1] : null
}

/** Pieces to mix in as wrong options. */
export const SUFFIX_POOL = ['-tion', '-ment', '-ness', '-ity', '-ance', '-ive', '-ous', '-able', '-al', '-ful', '-less', '-ly', '-en', '-ify', '-ise', '-ing', '-ed']
export const PREFIX_POOL = ['un-', 'dis-', 'in-', 'im-', 'de-', 'mis-']
