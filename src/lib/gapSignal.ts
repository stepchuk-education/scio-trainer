/* “Зверни увагу на тесті”: WHY the gap needs a noun / adjective / verb / adverb,
   read from the words right around the gap — explained as a chain of reasons, not a bare rule.
   e.g. “a clear ___ between”: a — артикль, clear — прикметник (який?); прикметник описує предмет,
   тож після нього потрібен іменник; between — уже не іменник, отже іменник — саме пропуск. */

export type GapPos = 'noun' | 'adj' | 'verb' | 'adv'

const set = (s: string) => new Set(s.split(' '))
const DET = set("a an the my your his her its our their this that these those some any no every each much many such another whose one's")
const PREP = set('of in on at for with without despite about after before by from into through during under over between against among towards toward upon within beyond since like as than')
const BE = set("is are was were be been being am 's seem seems seemed become becomes became feel feels felt look looks looked sound sounds remain remains remained appear appears appeared stay stays stayed prove proved get gets got")
const INTENS = set('very so too quite rather extremely really highly fairly more most less least incredibly surprisingly completely totally increasingly pretty deeply')
const MODAL = set("to will would can could must should may might shall did does do don't doesn't didn't cannot can't won't")
const SUBJ = set('i you he she it we they people everyone nobody')

const clean = (w: string) => w.toLowerCase().replace(/[^a-z'’]/g, '').replace('’', "'")

/** Part of speech of a formed word, by its ending (good enough for the answers in this course). */
export function posOf(answer: string, hint?: GapPos | 'any'): GapPos | null {
  if (hint && hint !== 'any') return hint
  const a = answer.toLowerCase()
  if (/(ify|ifies|ified|ise|ize|ises|izes|ised|ized)$/.test(a)) return 'verb'
  if (/ly$/.test(a) && !/(ly|ily)$/.test(a.replace(/ly$/, '')) && !/(friendly|lonely|lovely|likely|costly|early|daily|elderly)$/.test(a)) return 'adv'
  if (/(tion|sion|ment|ness|ity|ance|ence|ship|hood|ism|ist|ure|er|or|ies|ants|ents|ions|ments)$/.test(a)) return 'noun'
  if (/(ive|ous|able|ible|al|ful|less|ic|ant|ent|ary|ed|ing|y)$/.test(a)) return 'adj'
  if (/(en|ise|ize|ify|ate)s?$/.test(a)) return 'verb'
  return null
}

export interface GapSignal { snippet: string; lines: string[] }

export function gapSignal(sentence: string, answer: string, hint?: GapPos | 'any'): GapSignal | null {
  const [b, a] = sentence.split('___')
  if (a === undefined) return null
  const before = b.trim().split(/\s+/).filter(Boolean)
  const after = a.trim().split(/\s+/).filter(Boolean)
  const p1 = clean(before[before.length - 1] ?? ''), p2 = clean(before[before.length - 2] ?? '')
  const n1raw = after[0] ?? ''
  const n1 = clean(n1raw)
  const endsHere = !n1 || /^[.,;:!?)]/.test(n1raw)
  const snippet = [before.slice(-2).join(' '), '___', endsHere ? '' : after.slice(0, 1).join(' ').replace(/[.,;:!?]+$/, '')].join(' ').trim()
  const pos = posOf(answer, hint)
  const lines: string[] = []
  const label = (w: string) => (w === 'a' || w === 'an' || w === 'the' ? 'артикль' : '«чий? який саме?»')
  const nextNotNoun = endsHere || DET.has(n1) || ['out', 'up', 'away', 'off', 'down', 'back'].includes(n1) || PREP.has(n1) || n1 === 'and' || n1 === 'or' || n1 === 'that' || n1 === 'to' || BE.has(n1)

  const ing = /ing$/.test(answer.toLowerCase()), ed = /ed$/.test(answer.toLowerCase())
  // verb forms that look like adjectives: the sentence decides
  if (ing && (PREP.has(p1) && p1 !== 'like' && p1 !== 'than') && (DET.has(n1) || endsHere || PREP.has(n1) || n1 === 'out' || n1 === 'up')) {
    lines.push(`Перед пропуском прийменник «${p1}». Якщо після прийменника йде дія, вона має форму -ing: ${p1} + ${answer}.`)
    return { snippet, lines }
  }
  const beBefore = BE.has(p1) ? p1 : /ly$/.test(p1) && BE.has(p2) ? `${p2} ${p1}` : ''
  if ((ing || ed) && beBefore && (DET.has(n1) || PREP.has(n1) || ['out', 'up', 'away', 'off', 'down', 'back', 'by'].includes(n1))) {
    lines.push(ed
      ? `«${beBefore} ___ ${n1}»: be + форма на -ed — це пасив (з предметом щось зробили): ${beBefore} ${answer}.`
      : `«${beBefore} ___ ${n1}»: be + -ing — дія триває: ${beBefore} ${answer}.`)
    return { snippet, lines }
  }
  if (pos === 'noun') {
    if (DET.has(p1)) {
      lines.push(`Перед пропуском — «${p1}». Після артикля або слів my, this, their… завжди йде предмет: ${p1} + що? → іменник.`)
      if (nextNotNoun) lines.push(endsHere ? 'Далі речення закінчується — значить, іменник і є сам пропуск.' : `Після пропуску — «${n1}», це вже не іменник. Отже, іменник — саме пропуск.`)
      else lines.push(`Але обережно: якби одразу після пропуску стояв іменник (${p1} ___ decision), тоді пропуск був би прикметником.`)
    } else if (DET.has(p2) && !PREP.has(p1) && !BE.has(p1)) {
      lines.push(`«${p2} ${p1} ___»: ${p2} — ${label(p2)}, ${p1} — ознака (який?). Ознака завжди описує якийсь предмет, тож після неї потрібен іменник: ${p2} ${p1} + що?`)
      if (nextNotNoun && !endsHere) lines.push(`Після пропуску — «${n1}», це вже не предмет. Отже, предмет — саме пропуск → іменник.`)
    } else if (PREP.has(p1)) {
      lines.push(`Перед пропуском прийменник «${p1}». Після прийменника (despite, of, for, without…) іде іменник: ${p1} + що?`)
    } else if (n1 === 'of') {
      lines.push('Після пропуску — of. Модель «the ___ of …» майже завжди означає іменник: the ___ of = що саме і чого?')
    } else {
      lines.push('Пропуск відповідає на питання «що?» — це предмет або поняття → іменник.')
    }
  } else if (pos === 'adj') {
    if (DET.has(n1)) {
      // “___ the …”: not an adjective position at all — leave it to the item's own note
    } else if (BE.has(p1) || INTENS.has(p1)) {
      lines.push(`Перед пропуском — «${p1}». Після be / seem / become або very / so / too стоїть ознака: який? → прикметник.`)
    } else if (!endsHere && !nextNotNoun) {
      lines.push(`Після пропуску — «${n1}» (предмет). Перед предметом стоїть ознака: який ${n1}? → прикметник.`)
      if (DET.has(p1)) lines.push(`Модель «${p1} ___ ${n1}»: артикль + прикметник + іменник.`)
    } else if (!DET.has(p1)) {
      lines.push('Пропуск описує ознаку: який? яка? → прикметник.')
    }
  } else if (pos === 'verb') {
    if (MODAL.has(p1)) lines.push(`Перед пропуском — «${p1}». Після to / will / can / must / did іде дієслово в початковій формі.`)
    else if (SUBJ.has(p1) || /s$/.test(answer) || /ed$/.test(answer)) lines.push(`Пропуск — дія (що робить?) → дієслово. Перевір форму: тут потрібно «${answer}»${/ed$/.test(answer) ? ' — минулий час' : /s$/.test(answer) ? ' — he / she / it, теперішній час' : ''}.`)
    else lines.push('Пропуск — дія (що робить? що зробити?) → дієслово.')
  } else if (pos === 'adv') {
    lines.push(`Пропуск відповідає на питання «як?» — описує дію або ознаку, а не предмет → прислівник, зазвичай на -ly.`)
    if (!endsHere && !nextNotNoun && posOf(n1) === 'adj') lines.push(`Тут він підсилює ознаку «${n1}»: ${answer} ${n1} — наскільки?`)
  }
  if (!lines.length) return null
  return { snippet, lines }
}
