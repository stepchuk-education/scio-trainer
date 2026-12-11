/* The teacher's “what to help with”: patterns read from her answers, against what we teach (the secrets).
   Every insight says what was found, how sure we are (enough answers?) and shows examples.

   What can be read from the data we keep:
   · words      — marked “Knew it” and then failed (review / workout); words that keep coming back to “Not yet”
   · word formation — each wrong answer sorted: part of speech / suffix / spelling / form (plural, tense) / unknown word
   · strategy   — crossing out (secret “Cross out first”), blind guessing vs skipping (−⅓), rushing
   · secrets    — read or not for the task types she practises; accuracy before and after reading
   · reading & listening — word-for-word traps vs paraphrase (chosen option repeats the text, the right one says it in other words);
                           listening vs reading; short vs long texts
   · grammar    — weak topics, theory read or not
   · skips      — task types she keeps skipping */

import type { ItemAttempt, ReviewLog, TheoryMark, WordProgress } from './types'
import { mcqById, wfById, statKey, type McqItem } from './items'
import { typeById } from './taskTypes'
import { GRAMMAR } from '../content/grammar'
import { SECRETS } from '../content/secrets'
import { allWords } from './words'
import { posOf } from './gapSignal'
import { TRAP_UI, type TrapCode } from '../content/traps'

export type Area = 'words' | 'wf' | 'listening' | 'reading' | 'gap' | 'grammar' | 'strategy' | 'theory'
export interface Insight {
  id: string
  area: Area
  /** 3 — main problem, 2 — worth a lesson, 1 — to keep an eye on */
  level: 1 | 2 | 3
  title: string
  /** one line: what it means / what to do */
  hint: string
  /** examples: item attempts (open with ItemReview) or plain lines */
  attempts?: ItemAttempt[]
  lines?: string[]
}

export interface InsightInput {
  attempts: ItemAttempt[]
  logs: Pick<ReviewLog, 'word_id' | 'action' | 'day' | 'created_at'>[]
  progress: WordProgress[]
  marks: TheoryMark[]
  custom: Parameters<typeof allWords>[0]
}

const pct = (x: number) => `${Math.round(x * 100)}%`
const acc = (xs: ItemAttempt[]) => { const a = xs.filter((x) => !x.skipped); return a.length ? a.filter((x) => x.correct).length / a.length : null }
const READING = new Set(['en_long_text', 'en_short_texts', 'gap_long_text', 'gap_short_texts'])
const STRATEGY_TYPES = (k: string) => !k.startsWith('grammar') && k !== 'en_word_formation' && k !== 'other'

/* ---------- word formation: why the answer was wrong ---------- */

export type WfError = 'spelling' | 'pos' | 'suffix' | 'form' | 'unknown'
export const WF_ERROR_UA: Record<WfError, string> = {
  spelling: 'правопис (1–2 літери)',
  pos: 'не та частина мови',
  suffix: 'не той суфікс',
  form: 'форма: множина / час',
  unknown: 'не знає слова',
}

function lev(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

export function wfError(typed: string, answers: string[]): WfError {
  const t = typed.trim().toLowerCase()
  const best = answers.map((a) => a.toLowerCase()).sort((x, y) => lev(t, x) - lev(t, y))[0]
  const strip = (w: string) => w.replace(/(s|es|ed|d)$/, '')
  if (strip(t) === strip(best) || t + 's' === best || t === best + 's') return 'form'
  const pt0 = posOf(t), pb0 = posOf(best)
  if (pt0 && pb0 && pt0 !== pb0 && t.slice(0, 4) === best.slice(0, 4)) return 'pos'
  if (lev(t, best) <= (best.length > 8 ? 2 : 1)) return 'spelling'
  // same root: the first 4 letters match
  if (t.slice(0, 4) === best.slice(0, 4) || best.includes(t.slice(0, 5))) {
    const pt = posOf(t), pb = posOf(best)
    return pt && pb && pt !== pb ? 'pos' : 'suffix'
  }
  return 'unknown'
}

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

/* ---------- traps: how often each one was in front of her, and how often she chose it ---------- */

const FINE_UA: Record<string, string> = { 'ex:may': '«може» → «точно»', 'wd:num': 'числа й час', 'nm:advice': 'дослідження → порада', 'nm:scope': 'ширше, ніж у тексті', 'ws:old': 'стара думка' }
export interface TrapStat { code: TrapCode; met: number; fell: number; rate: number; listening: number; fine: string | null; examples: ItemAttempt[] }

export function trapStats(answered: ItemAttempt[]): TrapStat[] {
  const m = new Map<TrapCode, TrapStat & { fines: Map<string, number> }>()
  const get = (c: TrapCode) => m.get(c) ?? (m.set(c, { code: c, met: 0, fell: 0, rate: 0, listening: 0, fine: null, examples: [], fines: new Map() }), m.get(c)!)
  for (const a of answered) {
    const it = mcqById(a.item_id)
    if (!it?.traps || a.skipped) continue
    const seen = new Set(it.traps.filter(Boolean).map((t) => t!.split(':')[0] as TrapCode))
    for (const c of seen) get(c).met++
    const chosen = Number(a.answer.split('|')[0])
    const tag = !a.correct ? it.traps[chosen] : null
    if (tag) {
      const s = get(tag.split(':')[0] as TrapCode)
      s.fell++; s.examples.push(a)
      if (it.audio) s.listening++
      if (tag.includes(':')) s.fines.set(tag, (s.fines.get(tag) ?? 0) + 1)
    }
  }
  return [...m.values()].map((s) => {
    const f = [...s.fines.entries()].sort((a, b) => b[1] - a[1])[0]
    return { code: s.code, met: s.met, fell: s.fell, rate: s.met ? s.fell / s.met : 0, listening: s.listening, fine: f && f[1] >= 2 ? FINE_UA[f[0]] ?? null : null, examples: s.examples.reverse() }
  }).sort((a, b) => b.fell - a.fell)
}

/* ---------- the analysis ---------- */

export function insights(inp: InsightInput, from?: string): Insight[] {
  const out: Insight[] = []
  const at = inp.attempts.filter((a) => !a.item_id.startsWith('ww:') && (!from || a.day >= from))
  const answered = at.filter((a) => !a.skipped)
  const byKey = new Map<string, ItemAttempt[]>()
  for (const a of at) { const k = statKey(a.item_id); byKey.set(k, [...(byKey.get(k) ?? []), a]) }
  const words = new Map(allWords(inp.custom).map((w) => [w.id, w]))
  const marks0 = new Map(inp.marks.map((m) => [m.topic, m]))
  const wname = (id: string) => words.get(id)?.en ?? id

  // ── words: “Knew it” and then failed
  const knew = new Map<string, string>()
  for (const l of [...inp.logs].sort((a, b) => a.created_at.localeCompare(b.created_at))) if (l.action === 'know') knew.set(l.word_id, l.created_at)
  const failedAfter = new Set<string>()
  for (const l of inp.logs) if (l.action === 'review_fail' && knew.has(l.word_id) && l.created_at > knew.get(l.word_id)!) failedAfter.add(l.word_id)
  for (const a of inp.attempts) if (a.item_id.startsWith('ww:') && !a.item_id.startsWith('ww:~') && !a.correct) { const id = a.item_id.slice(3); if (knew.has(id)) failedAfter.add(id) }
  if (failedAfter.size) out.push({
    id: 'words-knew', area: 'words', level: failedAfter.size >= 3 ? 3 : 2,
    title: `«Знаю», але не згадала: ${failedAfter.size} ${failedAfter.size === 1 ? 'слово' : 'слів'}`,
    hint: 'Позначила слово як відоме, а повторення чи воркаут показали, що ні. Варто пояснити: «Knew it» — лише якщо впевнена й можеш ужити в реченні.',
    lines: [...failedAfter].map(wname),
  })
  // ── words: keep coming back
  const sticky = inp.progress.filter((p) => p.lapses >= 2).sort((a, b) => b.lapses - a.lapses)
  if (sticky.length) out.push({
    id: 'words-sticky', area: 'words', level: sticky.length >= 4 ? 2 : 1,
    title: `Слова, що не тримаються: ${sticky.length}`,
    hint: 'Двічі й більше випадали з пам’яті. Такі слова краще розібрати на уроці: сім’я слова, приклад, асоціація.',
    lines: sticky.slice(0, 12).map((p) => `${wname(p.word_id)} · ×${p.lapses}`),
  })

  // ── word formation: kinds of mistakes
  const wfWrong = answered.filter((a) => !a.correct && wfById(a.item_id) && a.answer.trim())
  if (wfWrong.length >= 3) {
    const kinds = new Map<WfError, ItemAttempt[]>()
    for (const a of wfWrong) { const k = wfError(a.answer, wfById(a.item_id)!.answers); kinds.set(k, [...(kinds.get(k) ?? []), a]) }
    const top = [...kinds.entries()].sort((a, b) => b[1].length - a[1].length)[0]
    const hints: Record<WfError, string> = {
      spelling: 'Знає, яке слово потрібне, але пише з помилкою — тренувати правопис (Spell Check, літери у воркауті); на тесті за правопис бал не дають.',
      pos: 'Не визначає, яка частина мови потрібна в пропуску. Повторити «Which form does the gap need»: слова навколо пропуску.',
      suffix: 'Частину мови визначає правильно, але плутає суфікси. Повторити значення суфіксів і сім’ї слів.',
      form: 'Слово правильне, але забуває множину чи час. Звичка: після відповіді перечитати речення цілком.',
      unknown: 'Не знає самого слова — це лексика, а не словотвір: додати сім’ї слів у картки.',
    }
    out.push({
      id: 'wf-errors', area: 'wf', level: top[1].length >= 4 ? 3 : 2,
      title: `Словотвір: найчастіше — ${WF_ERROR_UA[top[0]]} (${top[1].length} з ${wfWrong.length})`,
      hint: hints[top[0]],
      lines: [...kinds.entries()].sort((a, b) => b[1].length - a[1].length).map(([k, xs]) => `${WF_ERROR_UA[k]}: ${xs.length}`),
      attempts: top[1].slice(0, 8),
    })
  }

  // ── strategy: crossing out (MCQ, not grammar / WF)
  const strat = answered.filter((a) => STRATEGY_TYPES(statKey(a.item_id)) && a.eliminated != null)
  if (strat.length >= 8) {
    const crossed = strat.filter((a) => (a.eliminated ?? 0) > 0)
    const share = crossed.length / strat.length
    const aC = acc(crossed), aN = acc(strat.filter((a) => (a.eliminated ?? 0) === 0))
    if (share < 0.4) out.push({
      id: 'cross', area: 'strategy', level: share < 0.15 ? 2 : 1,
      title: `Майже не викреслює варіанти: ${pct(share)} відповідей`,
      hint: `Секретик «Cross out first» ще не став звичкою.${aC != null && aN != null && crossed.length >= 4 ? ` Коли викреслює — точність ${pct(aC)}, без цього — ${pct(aN)}.` : ''}`,
    })
    // blind guessing: wrong with nothing crossed, while skipping is allowed (−⅓)
    const blind = strat.filter((a) => !a.correct && (a.eliminated ?? 0) === 0)
    const skips = at.filter((a) => a.skipped && STRATEGY_TYPES(statKey(a.item_id))).length
    if (blind.length >= 5 && blind.length > skips * 2) out.push({
      id: 'guess', area: 'strategy', level: 2,
      title: `Вгадує навмання: ${blind.length} помилок без жодного викресленого варіанта`,
      hint: `Правило −⅓: якщо не можеш відкинути жодного варіанта — краще пропустити. Пропусків за цей час: ${skips}.`,
      attempts: blind.slice(0, 6),
    })
  }
  // rushing: single questions answered in a few seconds and wrong
  const rushed = answered.filter((a) => !a.correct && a.time_ms > 0 && a.time_ms < 7000 && mcqById(a.item_id) && !mcqById(a.item_id)!.set && STRATEGY_TYPES(statKey(a.item_id)))
  if (rushed.length >= 3) out.push({
    id: 'rush', area: 'strategy', level: rushed.length >= 6 ? 2 : 1,
    title: `Поспішає: ${rushed.length} помилок, відповідь менш ніж за 7 секунд`,
    hint: 'Відповідає, не дочитавши. Секретик «Time budget»: часу на одне питання більше, ніж здається.',
    attempts: rushed.slice(0, 6),
  })

  // ── reading & listening: the traps she falls into (options tagged in content/traps.ts)
  const tr = trapStats(answered)
  const trapsMark = marks0.get('traps')
  for (const x of tr.filter((x) => x.fell >= 2 && x.rate >= 0.25)) {
    out.push({
      id: `trap-${x.code}`, area: x.listening > x.fell / 2 ? 'listening' : 'reading', level: x.fell >= 4 && x.rate >= 0.4 ? 3 : 2,
      title: `Пастка «${TRAP_UI[x.code].en}»: попалась ${x.fell} з ${x.met} разів`,
      hint: `${TRAP_UI[x.code].tip}${x.fine ? ` Найчастіше: ${x.fine}.` : ''} ${trapsMark?.views ? `Сторінку «Traps» відкривала ${trapsMark.views}× ${trapsMark.seconds ? `(${Math.round(trapsMark.seconds / 60)} хв)` : ''}.` : 'Сторінку «Traps» ще не відкривала.'}`,
      attempts: x.examples.slice(0, 6),
    })
  }
  // listening vs reading
  const L = acc(byKey.get('en_listening') ?? []), R = acc([...(byKey.get('en_long_text') ?? []), ...(byKey.get('en_short_texts') ?? [])])
  const nL = (byKey.get('en_listening') ?? []).filter((a) => !a.skipped).length
  if (L != null && R != null && nL >= 6 && L < R - 0.15) out.push({
    id: 'ear', area: 'listening', level: L < 0.5 ? 3 : 2,
    title: `Слух слабший за читання: аудіювання ${pct(L)}, читання ${pct(R)}`,
    hint: 'Розуміє текст очима, але на слух губиться. Більше аудіювання з транскриптом після: послухати → прочитати → послухати ще раз.',
  })
  // short vs long texts
  const S = acc(byKey.get('en_short_texts') ?? []), Lg = acc(byKey.get('en_long_text') ?? [])
  if (S != null && Lg != null && Math.abs(S - Lg) >= 0.2 && (byKey.get('en_short_texts') ?? []).length + (byKey.get('en_long_text') ?? []).length >= 10) out.push({
    id: 'short-long', area: 'reading', level: 1,
    title: S < Lg ? `Короткі тексти даються гірше за довгі: ${pct(S)} проти ${pct(Lg)}` : `Довгі тексти даються гірше за короткі: ${pct(Lg)} проти ${pct(S)}`,
    hint: S < Lg ? 'Секретик «One text, one question»: у короткому тексті відповідь — у ключовому реченні, не вгадувати за темою.' : 'Секретик «Questions first, then the text»: спершу питання, потім шукати потрібний абзац; не читати все підряд.',
  })

  // ── secrets: read or not, for what she practises
  const marks = marks0
  for (const s of SECRETS.filter((x) => x.types.length)) {
    const xs = s.types.flatMap((t) => byKey.get(t) ?? []).filter((a) => !a.skipped)
    if (xs.length < 6) continue
    const m = marks.get(`secret:${s.id}`)
    const a = acc(xs)!
    if (!m || !m.views) {
      if (a < 0.7) out.push({ id: `secret-${s.id}`, area: 'theory', level: 2, title: `Не відкривала секретик «${s.title}»`, hint: `А в завданнях, до яких він, точність ${pct(a)} (${xs.length} відповідей). Варто прочитати разом.` })
    } else if (m.first_seen) {
      const before = acc(xs.filter((x) => x.created_at < m.first_seen!)), after = acc(xs.filter((x) => x.created_at >= m.first_seen!))
      const nAfter = xs.filter((x) => x.created_at >= m.first_seen!).length
      if (before != null && after != null && nAfter >= 4 && after <= before - 0.05) out.push({
        id: `secret-use-${s.id}`, area: 'theory', level: 1,
        title: `Прочитала «${s.title}», але результат не змінився`,
        hint: `До: ${pct(before)}, після: ${pct(after)}${m.seconds ? ` · на секретик ${Math.round(m.seconds / 60)} хв` : ''}. Можливо, прочитала, але не застосовує — перевірити на уроці.`,
      })
    }
  }

  // ── grammar: weak topics
  for (const g of GRAMMAR) {
    const xs = byKey.get(`grammar:${g.id}`) ?? []
    const a = acc(xs)
    if (a == null || xs.filter((x) => !x.skipped).length < 5 || a >= 0.6) continue
    const m = marks.get(`gr:${g.id}`)
    out.push({
      id: `gr-${g.id}`, area: 'grammar', level: a < 0.45 ? 3 : 2,
      title: `Граматика: ${g.title} — ${pct(a)}`,
      hint: !m?.views ? 'Теорію до теми не відкривала.' : m.status === 'lost' ? 'Позначила теорію «не розумію».' : 'Теорію читала, але в завданнях ще плутається.',
      attempts: xs.filter((x) => !x.correct && !x.skipped).slice(0, 6),
    })
  }

  // ── skips: task types she keeps skipping
  for (const [k, xs] of byKey) {
    const sk = xs.filter((x) => x.skipped).length
    if (xs.length >= 6 && sk / xs.length >= 0.35) out.push({
      id: `skip-${k}`, area: areaOf(k), level: 1,
      title: `Часто пропускає: ${labelOf(k)} — ${sk} з ${xs.length}`,
      hint: 'Пропуск — не помилка, але якщо це постійно один тип завдань, значить, він незрозумілий. Розібрати один приклад разом.',
    })
  }

  return out.sort((a, b) => b.level - a.level)
}

export function areaOf(key: string): Area {
  if (key.startsWith('grammar:')) return 'grammar'
  if (key === 'en_listening') return 'listening'
  if (READING.has(key)) return 'reading'
  if (key === 'en_word_formation') return 'wf'
  if (key.startsWith('gap_')) return 'gap'
  return 'reading'
}
export function labelOf(key: string): string {
  if (key.startsWith('grammar:')) return GRAMMAR.find((x) => x.id === key.slice(8))?.title ?? key
  const t = typeById(key)
  return t ? `${t.exam === 'gap' ? 'GAP · ' : ''}${t.ua}` : key
}

/** One sentence: what is weakest right now (the most serious insight). */
export function weakest(list: Insight[]): string | null {
  const top = list.find((x) => x.level === 3) ?? list.find((x) => x.level === 2)
  return top ? top.title : null
}
