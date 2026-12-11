import { SHORT_MK2, toItem } from './shortTexts'
import type { McqItem } from '../lib/items'
import type { WfItem } from './wordFormation'
import listening from './mockEn2Listening.json'

/**
 * SEALED English mock test 2 (week 7): 60 items in the real order and format, a little harder than mock 1.
 * Original texts written by ABROAD in the SCIO format; the recordings are the teacher's.
 * These items never appear in drills or in any other mock.
 */
type O = [string, string, string, string]
type A = 0 | 1 | 2 | 3
const WEEK = 7
const P = 'mk2'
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
const LONG = { title: 'Can we trust online reviews?', text:
`Before booking a hotel, choosing a restaurant or buying a pair of headphones, most of us now check what other customers have said. According to one survey, nine out of ten shoppers read online reviews before making a purchase, and many trust them as much as a personal recommendation from a friend. Yet there are good reasons to treat these reviews with more caution than we usually do.
The most obvious problem is that some reviews are simply fake. Companies have been caught paying people to write glowing comments about their own products — or damaging ones about their competitors'. Estimates of how many reviews are invented vary enormously, from around four per cent to more than a third, depending on the website and the type of product. What is clear is that the business of fake reviews is large enough for several governments to have introduced laws against it.
However, even genuine reviews can give a misleading picture. Researchers have noticed that ratings on many sites follow a "J-shaped" pattern: there are a lot of five-star reviews, quite a few one-star reviews, and relatively few in between. This is not because most products are either wonderful or terrible, but because the people who bother to write a review are usually those who feel strongly. Customers who were simply satisfied rarely take the time.
Timing matters too. Studies have shown that the first few reviews of a product have an unusually strong influence on later ones. If early buyers give high ratings, later customers tend to rate it more positively than they otherwise would, as if they did not want to disagree with the crowd. A product that is unlucky with its first reviews may never fully recover.
So how should a careful shopper read reviews? Experts suggest paying less attention to the average star rating and more to the content of the comments, particularly the three- and four-star ones, which are often the most balanced. Reviews that describe specific details — the noise of the air conditioning, the time a delivery took — are generally more reliable than vague praise. It is also worth checking whether many positive reviews appeared within a short period, which can be a sign that they were organised.
None of this means that reviews are useless. Taken together, thousands of opinions can still reveal real patterns. The point is to read them as evidence to be weighed, not as a verdict to be accepted.`,
  qs: [
    ['According to the first paragraph, what is true about most shoppers?', ['They distrust personal recommendations.', 'They read reviews before buying something.', 'They write reviews after every purchase.', 'They prefer shopping in person.'], 1, '«nine out of ten shoppers read online reviews before making a purchase».'],
    ['What does the text say about fake reviews?', ['They are always positive.', 'Nobody knows exactly how common they are.', 'They have disappeared thanks to new laws.', 'They only appear on hotel websites.'], 1, 'Оцінки «vary enormously, from around four per cent to more than a third» — точно невідомо.'],
    ['Why have some governments introduced laws?', ['Because reviews are too long', 'Because fake reviews have become a big business', 'Because shoppers asked for them', 'Because reviews damage competitors'], 1, '«the business of fake reviews is large enough for several governments to have introduced laws».'],
    ['What does the “J-shaped” pattern show?', ['Most products are excellent.', 'Ratings improve over time.', 'People with strong feelings are more likely to write reviews.', 'One-star reviews are usually fake.'], 2, '«the people who bother to write a review are usually those who feel strongly».'],
    ['The word “bother” (paragraph 3) is closest in meaning to…', ['make the effort', 'refuse', 'are paid', 'remember'], 0, 'bother to do sth = make the effort (потрудитися).'],
    ['What is said about customers who were simply satisfied?', ['They give five stars.', 'They seldom write reviews.', 'They write the most balanced reviews.', 'They read reviews more carefully.'], 1, '«Customers who were simply satisfied rarely take the time» — rarely = seldom.'],
    ['According to paragraph 4, early reviews…', ['are usually written by the company.', 'affect the way later customers rate a product.', 'are less reliable than later ones.', 'are removed after some time.'], 1, '«the first few reviews … have an unusually strong influence on later ones».'],
    ['Which reviews do experts recommend reading most carefully?', ['Five-star reviews', 'One-star reviews', 'Three- and four-star reviews', 'The most recent reviews'], 2, '«particularly the three- and four-star ones, which are often the most balanced».'],
    ['Why are reviews with specific details considered more reliable?', ['They are longer.', 'They are harder to invent convincingly.', 'They always mention problems.', 'They are written by experts.'], 1, 'Висновок: конкретні деталі важче вигадати, ніж «vague praise». Пряме слово «reliable» є в тексті, причина — підтекст.'],
    ['What might many positive reviews posted in a short time suggest?', ['The product has just become cheaper.', 'The reviews may have been organised.', 'The website has technical problems.', 'The product is new.'], 1, '«can be a sign that they were organised».'],
    ['What is the writer’s overall conclusion?', ['Online reviews should be ignored.', 'Reviews are useful if read critically.', 'Only expert reviews can be trusted.', 'Star ratings are more important than comments.'], 1, '«read them as evidence to be weighed, not as a verdict to be accepted» — корисні, якщо читати критично.'],
  ] as [string, O, A, string][] }
LONG.qs.forEach(([stem, options, answer, explain], qi) => items.push({
  id: `${P}-lt-${qi + 1}`, type: 'en_long_text', week: WEEK, set: `${P}-lt`, stem, options, answer, explain, passage: { title: LONG.title, text: LONG.text }, sealed: true,
}))

/* ───── Q24–27 · short texts ───── */
const SHORT: Array<{ title: string; text: string; q: [string, O, A, string] }> = [
  { title: 'Notice at a sports centre', text:
`The climbing wall will be closed every Tuesday morning in February while new routes are installed. Members who have booked a session at that time will be contacted and offered an alternative slot or a full refund. Group classes for beginners will continue as normal in the main hall.`,
    q: ['What will happen to members with a Tuesday morning booking?', ['They can climb in the main hall instead.', 'They will be offered another time or their money back.', 'They must book a beginners’ class.', 'They will lose their booking.'], 1, '«offered an alternative slot or a full refund».'] },
  { title: 'Message from a manager', text:
`Thanks to everyone for staying late on Friday to finish the report — the client was really impressed. As promised, you can all leave at three this Friday. Please make sure anything urgent is passed on to Tom, who has kindly offered to stay until five.`,
    q: ['Why is the manager writing?', ['To ask staff to work late again', 'To complain about the report', 'To thank staff and give them some time off', 'To introduce a new colleague'], 2, 'Подяка + ранній вихід у п’ятницю = some time off.'] },
  { title: 'Book review', text:
`Few debut novels arrive with as much publicity as this one, and for the first hundred pages it seems to deserve it. The characters are vivid and the dialogue sharp. Unfortunately, the second half loses its way, and the ending feels rushed, as if the author had simply run out of ideas.`,
    q: ['What does the reviewer think of the novel?', ['It is excellent from start to finish.', 'It starts well but becomes disappointing.', 'It does not deserve any attention.', 'It is better than the author’s previous books.'], 1, 'Перші 100 сторінок хороші, друга половина «loses its way». Це перший роман (debut), тож попередніх книжок немає.'] },
  { title: 'Course information', text:
`This evening course in digital photography assumes no previous experience. Participants are expected to bring a camera with manual settings; smartphones are not suitable, as we will be adjusting exposure by hand. A limited number of cameras can be borrowed from the college, but these must be reserved in advance.`,
    q: ['What should a participant without a suitable camera do?', ['Use a smartphone instead', 'Reserve a college camera before the course', 'Buy a camera at the first lesson', 'Choose a different course'], 1, '«cameras can be borrowed from the college, but these must be reserved in advance».'] },
]
/* the first short texts are retired (kept for old answers); the mock now uses the real SCIO format */
export const MK2_RETIRED_SHORT: McqItem[] = SHORT.map((t, i) => ({
  id: `${P}-st-${i + 1}`, type: 'en_short_texts', week: WEEK, stem: t.q[0], options: t.q[1], answer: t.q[2], explain: t.q[3], passage: { title: t.title, text: t.text }, sealed: true,
}))
SHORT_MK2.forEach((x) => items.push(toItem(x, true)))

/* ───── Q28–43 · gap texts (2 × 8) ───── */
const GAPS: Array<{ title: string; text: string; gaps: [O, A, string][] }> = [
  { title: 'The missed flight', text:
`Last summer, my brother Alex missed a flight to Lisbon by just four minutes. If he (1) ___ a taxi instead of waiting for the bus, he would have caught it easily. Of course, he blamed everyone except himself. "The airline (2) ___ have waited," he kept saying. "They could see I was running."
In the end, the airline offered him a seat on the next flight, (3) ___ was leaving eight hours later. Alex is not a person who enjoys (4) ___, so he spent the time wandering around the airport, complaining loudly to anyone who would listen.
That was when he met Sofia, (5) ___ flight had also been delayed. They started talking about travel, and by the time the plane (6) ___, they had already planned a day trip together.
Two years later, they are getting married. "If I (7) ___ that bus," Alex says now, "I would never have met her." He still refuses to admit that the delay was his own fault, but he no longer complains about it. In fact, he says that missing that flight is the best thing that has ever (8) ___ to him.`,
    gaps: [
      [['took', 'had taken', 'would take', 'has taken'], 1, 'Third conditional: If + past perfect, would have + V3.'],
      [['should', 'must', 'can', 'would'], 0, 'Критика минулого: should have waited — «мали б почекати».'],
      [['who', 'that', 'which', 'what'], 2, 'Non-defining relative clause після коми про річ → which (that не вживається після коми).'],
      [['to wait', 'waiting', 'wait', 'to waiting'], 1, 'enjoy + -ing.'],
      [['who', 'whose', 'which', 'whom'], 1, 'Чий рейс → whose flight.'],
      [['took off', 'had taken off', 'was taking off', 'takes off'], 0, 'by the time + past simple; головна дія — past perfect (had already planned).'],
      [['caught', 'had caught', 'would catch', 'have caught'], 1, 'Third conditional: If I had caught that bus…'],
      [['happened', 'happen', 'happening', 'been happened'], 0, 'has ever happened — present perfect; happen — неперехідне, пасиву немає.'],
    ] },
  { title: 'Rethinking homework', text:
`Few topics divide parents and teachers as much as homework. Supporters argue that it teaches discipline and gives pupils extra practice. Critics, (1) ___, claim that it causes stress and takes time away from rest and family life.
Research suggests the truth depends largely (2) ___ age. For teenagers, a moderate amount of homework is linked to better results. For young children, (3) ___, the benefits are small or non-existent, (4) ___ many parents believe that more homework means a better education.
The type of task also matters. Repetitive exercises (5) ___ little to learning, whereas tasks that ask pupils to apply what they know in a new situation are far more effective. (6) ___ several countries have reduced homework in primary schools, others have increased it, hoping to raise standards.
One thing most experts agree on is that homework should never be given simply out of habit. As one head teacher put it, "If a task does not help a child learn something, it is better to let them go outside and play." The challenge for schools is to (7) ___ a balance between practice and free time — and to explain their (8) ___ clearly to parents.`,
    gaps: [
      [['therefore', 'however', 'moreover', 'for instance'], 1, 'Протилежна думка → however.'],
      [['of', 'from', 'on', 'in'], 2, 'depend ON.'],
      [['in contrast', 'as a result', 'in addition', 'similarly'], 0, 'Протиставлення підліткам → in contrast.'],
      [['because', 'despite', 'although', 'so'], 2, 'although + речення (despite + іменник / -ing).'],
      [['add', 'contribute', 'bring', 'make'], 1, 'contribute little TO learning.'],
      [['Since', 'While', 'Unless', 'Because'], 1, 'While = whereas (одні … інші).'],
      [['make', 'find', 'take', 'give'], 1, 'find / strike a balance — колокація.'],
      [['approach', 'approaching', 'approached', 'approachable'], 0, 'their + ___ → іменник approach (підхід).'],
    ] },
]
GAPS.forEach((t, ti) => {
  const set = `${P}-gt-${ti + 1}`
  t.gaps.forEach(([options, answer, explain], gi) => items.push({
    id: `${set}-${gi + 1}`, type: 'en_gap_text', week: WEEK, set, gap: gi + 1, stem: `Gap (${gi + 1})`, options, answer, explain, passage: { title: t.title, text: t.text }, sealed: true,
  }))
})

/* ───── Q44–52 · sentence gaps ───── */
const SG: Array<[string, O, A, string]> = [
  ['Unless you ___ your ticket in advance, you won’t get a seat.', ['book', 'will book', 'don’t book', 'booked'], 0, 'unless = if not; після unless — стверджувальна форма present simple.'],
  ['She ___ have left already — her coat is still here.', ['must', 'can’t', 'should', 'might'], 1, 'Логічна неможливість у минулому → can’t have left.'],
  ['I’m not used to ___ up so early.', ['get', 'getting', 'got', 'have got'], 1, 'be used to + -ing (звиклий).'],
  ['The decision was based ___ the results of the survey.', ['in', 'on', 'from', 'at'], 1, 'based ON.'],
  ['The new rules will ___ next month.', ['come into force', 'come across', 'come up', 'come round'], 0, 'come into force = набрати чинності.'],
  ['Which word is closest in meaning to **reluctance** in “Her reluctance to change was obvious”?', ['eagerness', 'unwillingness', 'ability', 'decision'], 1, 'reluctance = unwillingness (небажання).'],
  ['There is very ___ milk left — we need to buy some.', ['few', 'little', 'a few', 'many'], 1, 'milk — незлічуване → little; very little = майже немає.'],
  ['This flat is ___ bigger than the one we saw yesterday.', ['much', 'more', 'very', 'most'], 0, 'Підсилення порівняльного ступеня → much bigger.'],
  ['Which word is closest in meaning to **thorough** in “The police carried out a thorough investigation”?', ['quick and simple', 'careful and complete', 'secret and hidden', 'long and expensive'], 1, 'thorough = careful and complete (ретельний).'],
]
SG.forEach(([stem, options, answer, explain], i) => items.push({
  id: `${P}-sg-${i + 1}`, type: 'en_sentence_gap', week: WEEK, stem, options, answer, explain, sealed: true,
}))

/** spread correct letters (deterministic by id) — the source lists the key mostly in one place */
function shuffleKey(item: McqItem) {
  let h = 2166136261
  for (let i = 0; i < item.id.length; i++) { h ^= item.id.charCodeAt(i); h = Math.imul(h, 16777619) }
  const rnd = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000 }
  const order = [0, 1, 2, 3]
  for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]] }
  item.options = order.map((k) => item.options[k]) as O
  item.answer = order.indexOf(item.answer) as A
}
items.forEach((i) => { if (i.type !== 'en_listening') shuffleKey(i) })

export const SEALED_EN_MOCK_2: McqItem[] = items

/* ───── Q53–60 · word formation (no penalty) ───── */
const WF: Array<[string, string, string[], string]> = [
  ['The museum’s new exhibition attracted a record number of ___.', 'VISIT', ['visitors'], 'a number of ___ → іменник у множині; люди → -or: visitor → visitors.'],
  ['It is ___ to drive in this weather without winter tyres.', 'RESPONSIBLE', ['irresponsible'], 'Зміст негативний (без зимових шин) → заперечення; перед r → ir-: irresponsible.'],
  ['The company plans to ___ its offices so that more people can work from home.', 'MODERN', ['modernise', 'modernize'], 'to + ___ → дієслово: modern → modernise (-ise: зробити таким).'],
  ['There was a long ___ before anyone answered the question.', 'SILENT', ['silence'], 'a long ___ → іменник: silent → silence (-ent → -ence).'],
  ['She spoke so ___ that everyone in the hall was moved.', 'PASSION', ['passionately'], 'Описує дієслово spoke → прислівник: passion → passionate → passionately.'],
  ['The ___ of the bridge took longer than expected.', 'STRONG', ['strengthening'], 'the ___ of → іменник-процес: strong → strengthen → strengthening.'],
  ['His explanation was completely ___ — nobody believed it.', 'CONVINCE', ['unconvincing'], 'nobody believed it → заперечення + «який не переконує»: un + convincing.'],
  ['The government has promised to ___ the tax system.', 'SIMPLE', ['simplify'], 'to + ___ → дієслово: simple → simplify (-ify: зробити таким).'],
]
export const SEALED_EN_MOCK_2_WF: WfItem[] = WF.map(([sentence, base, answers, explain], i) => ({
  id: `${P}-wf-${i + 1}`, week: WEEK, group: 'real', sentence, base, answers, affix: null, explain,
}))
