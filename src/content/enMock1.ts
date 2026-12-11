import { SHORT_MK1, toItem } from './shortTexts'
import type { McqItem } from '../lib/items'
import type { WfItem } from './wordFormation'
import listening from './mockEn1Listening.json'

/**
 * SEALED English mock test 1 (week 2): 60 items in the real order and format.
 * Original texts written by ABROAD in the SCIO format; the recordings are the teacher's.
 * These items never appear in drills, so the first in-app English mock is a genuinely new test.
 */
type O = [string, string, string, string]
type A = 0 | 1 | 2 | 3
const WEEK = 2
const items: McqItem[] = []

/* ───── Q1–12 · listening: 1 long recording (6 questions) + 6 short ones ───── */
interface RawL { id: string; kind: 'long' | 'short'; title: string; lines: [string, string][]; questions: [string, string[], number, string][] }
for (const r of listening.items as unknown as RawL[]) {
  const order: string[] = []
  for (const [c] of r.lines) if (!order.includes(c)) order.push(c)
  const name = (c: string) => (order.length === 1 ? 'Speaker' : `Speaker ${'ABCD'[order.indexOf(c)]}`)
  const audio = { src: `/audio/${r.id}.mp3?v=1`, title: r.title, transcript: r.lines.map(([c, t]) => [name(c), t] as [string, string]) }
  r.questions.forEach(([stem, options, answer, explain], qi) => items.push({
    id: r.kind === 'long' ? `${r.id}-${qi + 1}` : r.id, type: 'en_listening', week: WEEK,
    set: r.kind === 'long' ? r.id : undefined, stem, options: options as O, answer: answer as A, explain, audio, sealed: true,
  }))
}

/* ───── Q13–23 · long text ───── */
const LONG = { title: 'Should we all work four days a week?', text:
`When a small software company in New Zealand decided in 2018 to let its staff work four days a week for the same pay, most people expected the experiment to fail. Instead, the company reported that productivity had stayed the same, while stress levels had fallen sharply. Since then, hundreds of businesses around the world have tried the idea, and the "four-day week" has moved from the edges of economic debate into the mainstream.
The largest trial so far took place in the United Kingdom in 2022. Around seventy companies, from banks to fish-and-chip shops, reduced working hours by twenty per cent without cutting salaries. At the end of six months, more than ninety per cent of them decided to continue. Employees reported sleeping better and taking fewer sick days, and many companies found it easier to keep their staff. Revenue, on average, did not fall.
Supporters argue that these results show what many workers have long suspected: that a great deal of time in the traditional working week is wasted. Long meetings, unnecessary emails and constant interruptions, they say, make people busy without making them productive. When time becomes limited, teams are forced to decide what really matters.
Critics, however, point out that the trials were voluntary. The companies that took part were, by definition, the ones most likely to make the system work. A hospital, a school or a factory cannot simply close one day a week, and in many jobs, fewer hours inevitably mean less work done. Some economists also warn that the benefits may fade once the novelty wears off.
There is also the question of what people do with the extra day. In some cases, employees simply took on a second job, which defeats the purpose. Others found that the remaining four days became so intense that they felt more tired, not less. Researchers stress that the four-day week works best when it is accompanied by real changes in how work is organised, rather than squeezing five days of tasks into four.
For now, the four-day week remains the exception rather than the rule. Yet the debate has already changed the way many people think about work. As one manager involved in the UK trial put it, "We used to measure how long people were at their desks. Now we ask what they actually achieve."`,
  qs: [
    ['What did most people expect from the New Zealand experiment?', ['That it would make staff more productive', 'That it would not succeed', 'That other companies would copy it', 'That salaries would be reduced'], 1, '«most people expected the experiment to fail» = would not succeed.'],
    ['What happened at the New Zealand company?', ['Staff produced more but felt more stressed.', 'Staff produced the same and felt less stressed.', 'Staff produced less but were happier.', 'Staff asked to return to five days.'], 1, '«productivity had stayed the same, while stress levels had fallen sharply».'],
    ['Which companies took part in the UK trial?', ['Only technology companies', 'Only large banks', 'A wide range of businesses', 'Mainly hospitals and schools'], 2, '«from banks to fish-and-chip shops» — дуже різні компанії.'],
    ['What did most UK companies decide after six months?', ['To stop the trial', 'To keep the four-day week', 'To reduce salaries', 'To extend the trial for another six months'], 1, '«more than ninety per cent of them decided to continue».'],
    ['Which result of the UK trial is NOT mentioned?', ['Employees slept better.', 'Fewer people were off sick.', 'Companies earned much more money.', 'Staff were more likely to stay.'], 2, 'Про дохід сказано «did not fall», а не «зріс». Пастка на NOT.'],
    ['According to supporters, why can people do the same work in fewer days?', ['They work faster under pressure from managers.', 'Much of the normal working week is not used well.', 'Technology does most of the work.', 'They take shorter lunch breaks.'], 1, '«a great deal of time in the traditional working week is wasted».'],
    ['What is the critics’ point about the trials being voluntary?', ['Workers were forced to take part.', 'The results may look better than they would elsewhere.', 'The trials were too short.', 'Companies were paid to take part.'], 1, 'Брали участь ті, кому найлегше — результати можуть бути кращими, ніж у середньому.'],
    ['The phrase “once the novelty wears off” (paragraph 4) refers to the time when…', ['the system is no longer new and exciting', 'workers become too tired', 'the trial officially ends', 'salaries start to fall'], 0, 'novelty wears off = новизна минає.'],
    ['Why did some employees feel more tired?', ['They had to work on Saturdays.', 'They had to do five days’ work in four.', 'They could not sleep on their day off.', 'Their managers checked on them constantly.'], 1, '«the remaining four days became so intense» → п’ять днів роботи в чотири.'],
    ['What do researchers say is necessary for the four-day week to work?', ['Higher salaries', 'Fewer employees', 'Changes in how work is organised', 'Government support'], 2, '«accompanied by real changes in how work is organised».'],
    ['What is the main idea of the final paragraph?', ['The four-day week will soon become normal everywhere.', 'The debate has changed how success at work is judged.', 'Managers are against the four-day week.', 'People now spend more time at their desks.'], 1, 'Менеджер: раніше міряли години, тепер — результат.'],
  ] as [string, O, A, string][] }
LONG.qs.forEach(([stem, options, answer, explain], qi) => items.push({
  id: `mk1-lt-${qi + 1}`, type: 'en_long_text', week: WEEK, set: 'mk1-lt', stem, options, answer, explain, passage: { title: LONG.title, text: LONG.text }, sealed: true,
}))

/* ───── Q24–27 · short texts ───── */
const SHORT: Array<{ title: string; text: string; q: [string, O, A, string] }> = [
  { title: 'Notice in a block of flats', text:
`From next Monday, the recycling bins will be moved from the courtyard to the area next to the car park. Please do not leave bags on the ground: if the bins are full, take your rubbish back and try again the following day. Collection days remain unchanged.`,
    q: ['What should residents do if the bins are full?', ['Leave the bags next to the bins.', 'Take the rubbish to the car park.', 'Keep the rubbish and return later.', 'Contact the collection service.'], 2, '«take your rubbish back and try again the following day».'] },
  { title: 'Email to a student', text:
`Dear Ms Novak, thank you for your application to the summer course. Unfortunately, the advanced group is already full. We would be happy to offer you a place in the intermediate group, which starts on the same date. If you would prefer to wait, we will contact you as soon as a place becomes available.`,
    q: ['What is the main purpose of the email?', ['To confirm a place in the advanced group', 'To offer an alternative', 'To cancel the summer course', 'To ask the student to pay'], 1, 'Просунута група заповнена — пропонують середню (альтернатива).'] },
  { title: 'Online review', text:
`I bought these headphones mainly for running, and for that they are perfect: light, comfortable and they never fall out. The battery lasts all week. My only complaint is that the sound is a little thin compared with more expensive models — but at this price, I wasn’t expecting miracles.`,
    q: ['What does the writer say about the sound quality?', ['It is excellent.', 'It is worse than the price suggests.', 'It is acceptable for the price.', 'It is the reason she returned them.'], 2, '«at this price, I wasn’t expecting miracles» → для такої ціни прийнятно.'] },
  { title: 'Advert for a volunteer programme', text:
`Do you have two hours a week? Our reading programme pairs volunteers with children who need extra support. You don’t need teaching experience — just patience and a love of books. All volunteers receive a short training course before they start, and sessions take place at local libraries after school.`,
    q: ['What do volunteers need to have?', ['Teaching qualifications', 'Their own books', 'Patience', 'A free morning every week'], 2, '«You don’t need teaching experience — just patience and a love of books».'] },
]
/* the first short texts are retired (kept for old answers); the mock now uses the real SCIO format */
export const MK1_RETIRED_SHORT: McqItem[] = SHORT.map((t, i) => ({
  id: `mk1-st-${i + 1}`, type: 'en_short_texts', week: WEEK, stem: t.q[0], options: t.q[1], answer: t.q[2], explain: t.q[3], passage: { title: t.title, text: t.text }, sealed: true,
}))
SHORT_MK1.forEach((x) => items.push(toItem(x, true)))

/* ───── Q28–43 · gap texts (2 × 8) ───── */
const GAPS: Array<{ title: string; text: string; gaps: [O, A, string][] }> = [
  { title: 'The bridge that waited', text:
`The old bridge in our town (1) ___ in 1902, and for more than a century it carried horses, cars and, eventually, buses across the river. By the time engineers inspected it in 2019, cracks (2) ___ in several places, and the council closed it immediately. For almost two years, people (3) ___ a twenty-minute detour to reach the town centre.
Repairs finally began in 2021. Workers (4) ___ on the bridge for eighteen months when they made a surprising discovery: a metal box hidden inside one of the supports. It (5) ___ there by the original builders and contained newspapers, coins and a letter addressed "to the people of the future".
The bridge reopened (6) ___ March last year. Since then, the letter (7) ___ on display at the town museum, and thousands of visitors have come to read it. The builders, it seems, had expected the bridge to last at least a hundred years — and they were right. "We have added our own letter," says the project manager, "and hope someone finds it (8) ___ 2125."`,
    gaps: [
      [['built', 'was built', 'has been built', 'had built'], 1, 'Пасив у минулому: was built in 1902.'],
      [['appeared', 'have appeared', 'had appeared', 'were appearing'], 2, 'By the time + past → past perfect: had appeared.'],
      [['had to make', 'have to make', 'must make', 'had made'], 0, 'Минуле зобов’язання протягом двох років → had to make.'],
      [['worked', 'have worked', 'had been working', 'were working'], 2, 'Тривала дія до моменту в минулому (for eighteen months … when) → past perfect continuous.'],
      [['has been left', 'had been left', 'left', 'was leaving'], 1, 'Залишили раніше за знахідку + пасив → had been left.'],
      [['on', 'at', 'in', 'by'], 2, 'in + місяць: in March.'],
      [['is', 'has been', 'was', 'had been'], 1, 'Since then → present perfect: has been on display.'],
      [['by', 'until', 'since', 'during'], 0, 'Дедлайн / не пізніше → by 2125.'],
    ] },
  { title: 'Why we remember songs', text:
`Most of us can sing along to songs we have not heard for years, yet we struggle to remember what we had for lunch two days ago. Scientists believe this is (1) ___ music activates several areas of the brain at once. Rhythm, melody and emotion all help to "fix" words in our memory, (2) ___ a single sentence of plain text has none of these supports.
This effect is so strong that some teachers use music to help students learn (3) ___ subjects as chemistry or foreign languages. In one study, adults who learned Hungarian phrases by singing them remembered (4) ___ twice as many phrases as those who simply spoke them.
Music can even help people with serious memory problems. Patients with dementia who can no longer recognise their own family members are often still able to sing songs from their youth. For carers, this can be a way to (5) ___ with someone who otherwise seems unreachable.
(6) ___, music does not help with every kind of learning. Background music with lyrics can actually make it harder to concentrate on reading, because the brain tries to process both sets of words at the same time. The (7) ___ seems to be simple: sing what you want to remember, but (8) ___ the radio off when you need to think.`,
    gaps: [
      [['because', 'despite', 'so', 'although'], 0, 'Пояснення причини → because.'],
      [['whereas', 'because', 'so that', 'unless'], 0, 'Протиставлення двох частин → whereas.'],
      [['so', 'such', 'as', 'like'], 1, 'such + іменник + as: such subjects as chemistry.'],
      [['near', 'nearly', 'nearby', 'nearest'], 1, 'Перед числом «майже» → прислівник nearly.'],
      [['connect', 'contact', 'join', 'relate'], 0, 'connect with someone — встановити зв’язок з людиною.'],
      [['Moreover', 'However', 'Therefore', 'For example'], 1, 'Новий абзац суперечить попередньому → However.'],
      [['lesson', 'lessen', 'lessening', 'lessened'], 0, 'the + іменник → lesson (урок, висновок). lessen — дієслово «зменшити».'],
      [['turn', 'turning', 'to turn', 'turned'], 0, 'Паралель до наказу «sing …, but turn … off» → turn.'],
    ] },
]
GAPS.forEach((t, ti) => {
  const set = `mk1-gt-${ti + 1}`
  t.gaps.forEach(([options, answer, explain], gi) => items.push({
    id: `${set}-${gi + 1}`, type: 'en_gap_text', week: WEEK, set, gap: gi + 1, stem: `Gap (${gi + 1})`, options, answer, explain, passage: { title: t.title, text: t.text }, sealed: true,
  }))
})

/* ───── Q44–52 · sentence gaps ───── */
const SG: Array<[string, O, A, string]> = [
  ['She ___ in Prague for five years before she moved to Vienna.', ['has lived', 'had lived', 'lives', 'is living'], 1, 'Дія до іншої дії в минулому → past perfect.'],
  ['I’ve been waiting for the bus ___ half past seven.', ['for', 'since', 'from', 'during'], 1, 'since + точка відліку.'],
  ['The concert was ___ because the singer was ill.', ['called off', 'called on', 'called up', 'called back'], 0, 'call off = скасувати.'],
  ['We ___ each other since we were children.', ['know', 'knew', 'have known', 'are knowing'], 2, 'since + стан до зараз → present perfect (know — не вживається в continuous).'],
  ['You need to fill ___ this form before your interview.', ['in', 'up', 'on', 'at'], 0, 'fill in a form = заповнити бланк.'],
  ['Which word is closest in meaning to **essential** in “Water is essential for life”?', ['useful', 'necessary', 'common', 'pleasant'], 1, 'essential = necessary (необхідний).'],
  ['It was the most exciting match I ___.', ['ever saw', 'have ever seen', 'had ever see', 'ever see'], 1, 'Найвищий ступінь + досвід до зараз → present perfect.'],
  ['The museum is open every day ___ Mondays.', ['except', 'besides', 'without', 'unless'], 0, 'except = крім (виняток).'],
  ['Which word is closest in meaning to **reluctant** in “He was reluctant to leave”?', ['eager', 'unwilling', 'ready', 'afraid'], 1, 'reluctant = unwilling (неохочий).'],
]
SG.forEach(([stem, options, answer, explain], i) => items.push({
  id: `mk1-sg-${i + 1}`, type: 'en_sentence_gap', week: WEEK, stem, options, answer, explain, sealed: true,
}))

items.forEach((i) => { if (i.type !== 'en_listening') shuffleKey(i) })

/** spread correct letters (deterministic by id) — the source texts mostly list the key in one place */
function shuffleKey(item: McqItem) {
  let h = 2166136261
  for (let i = 0; i < item.id.length; i++) { h ^= item.id.charCodeAt(i); h = Math.imul(h, 16777619) }
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000 }
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  item.options = order.map((k) => item.options[k]) as O
  item.answer = order.indexOf(item.answer) as A
}

export const SEALED_EN_MOCK: McqItem[] = items

/* ───── Q53–60 · word formation (no penalty) ───── */
const WF: Array<[string, string, string[], string]> = [
  ['The ___ of the new library took almost three years.', 'CONSTRUCT', ['construction'], 'the ___ of → іменник: construct → construction (-tion: процес або результат дії).'],
  ['Her ___ to help others made her very popular.', 'WILLING', ['willingness'], 'Her + ___ → іменник. willing (прикм.) → willingness (-ness: якість).'],
  ['It was a very ___ decision, and everyone agreed with it.', 'SENSE', ['sensible'], 'a very ___ decision → прикметник. sense → sensible (розсудливий). Не плутай із sensitive (чутливий).'],
  ['The instructions were so ___ that nobody understood them.', 'CONFUSE', ['confusing'], 'Інструкції викликають розгубленість → -ing: confusing. (confused — про людину, яка розгубилася.)'],
  ['He apologised for his ___ behaviour at the party.', 'POLITE', ['impolite'], 'apologised → поведінка була погана → заперечення: im + polite.'],
  ['The company plans to ___ its range of products next year.', 'WIDE', ['widen'], 'to + ___ → дієслово: wide → widen (-en: зробити ширшим).'],
  ['___, the weather improved just before the wedding.', 'LUCK', ['luckily', 'fortunately'], 'На початку речення, описує все речення → прислівник: luck → lucky → luckily.'],
  ['There has been a sharp ___ in the number of tourists this year.', 'GROW', ['growth'], 'a sharp ___ → іменник. grow → growth (не growing).'],
]
export const SEALED_EN_MOCK_WF: WfItem[] = WF.map(([sentence, base, answers, explain], i) => ({
  id: `mk1-wf-${i + 1}`, week: WEEK, group: 'real', sentence, base, answers, affix: null, explain,
}))
