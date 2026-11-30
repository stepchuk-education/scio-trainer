import type { McqItem } from '../lib/items'
import { GRAMMAR_2 } from './grammar2'

/** Grammar topics. Rule = short, example-first; items are original Scio-format MCQs. */
export interface GrammarTopic {
  id: string
  week: number
  title: string
  ua: string
  rule: RuleBlock[]
  items: McqItem[]
}

export interface RuleBlock {
  head: string
  ua: string
  examples: string[]
}

type Q = [string, [string, string, string, string], 0 | 1 | 2 | 3, string]
const qs = (topic: string, week: number, rows: Q[]): McqItem[] =>
  rows.map(([stem, options, answer, explain], i) => ({
    id: `g-${topic}-${String(i + 1).padStart(2, '0')}`,
    type: 'grammar', topic, week, stem, options, answer, explain,
  }))

const TENSES: Q[] = [
  ['I ___ to Paris three times, but I’d love to go again.', ['have been', 'went', 'was going', 'am going'], 0, 'Досвід «скільки разів у житті» без конкретного часу → present perfect.'],
  ['We ___ the film last night and absolutely loved it.', ['have watched', 'watched', 'watch', 'are watching'], 1, '«last night» — конкретний час у минулому → past simple. Present perfect з такими словами не вживається.'],
  ['Look out of the window! It ___ again.', ['snows', 'has snowed', 'is snowing', 'snowed'], 2, '«Look!» — дія відбувається просто зараз → present continuous.'],
  ['She usually ___ to school by bus, but today she’s walking.', ['goes', 'is going', 'has gone', 'went'], 0, '«usually» — звичка → present simple. Тимчасове «today» — continuous (she’s walking).'],
  ['How long ___ in this city? — Since 2020.', ['do you live', 'are you living', 'have you lived', 'did you live'], 2, '«How long…?» про період, що триває досі (відповідь since 2020) → present perfect.'],
  ['When I was a child, I ___ many vegetables.', ['haven’t eaten', 'didn’t eat', 'don’t eat', 'am not eating'], 1, '«When I was a child» — завершений період у минулому → past simple.'],
  ['___ you ever ___ sushi?', ['Did … try', 'Have … tried', 'Do … try', 'Are … trying'], 1, '«ever» — досвід за все життя → present perfect: Have you ever tried…?'],
  ['Water ___ at 100 degrees Celsius.', ['boils', 'is boiling', 'has boiled', 'boiled'], 0, 'Загальний факт / закон природи → present simple.'],
  ['Shakespeare ___ more than 30 plays.', ['has written', 'wrote', 'writes', 'is writing'], 1, 'Шекспір помер — його «період» завершений → past simple.'],
  ['This is the best coffee I ___.', ['ever drank', 'have ever drunk', 'am ever drinking', 'ever drink'], 1, 'Після найвищого ступеня (the best… I…) → present perfect + ever.'],
  ['At the moment, the company ___ a new app for students.', ['develops', 'is developing', 'has developed', 'developed'], 1, '«At the moment» — процес триває зараз → present continuous.'],
  ['She ___ to Prague in 2019.', ['has moved', 'moved', 'moves', 'is moving'], 1, '«in 2019» — точна дата в минулому → past simple.'],
  ['They ___ married for ten years and they’re still very happy.', ['are', 'were', 'have been', 'had been'], 2, '«for ten years» + досі (still happy) → present perfect. «are married for» — типова помилка.'],
  ['I ___ what you mean. Can you explain it again?', ['am not understanding', 'don’t understand', 'haven’t understood', 'didn’t understand'], 1, 'understand — дієслово стану (stative), у continuous не вживається → present simple.'],
  ['Prices ___ steadily since the start of the year.', ['rise', 'rose', 'have risen', 'are rising'], 2, '«since the start of the year» → present perfect.'],
  ['When ___ the news?', ['have you heard', 'did you hear', 'do you hear', 'are you hearing'], 1, 'Питання «When…?» про конкретний момент → past simple. «When have you…» — помилка.'],
  ['Every summer we ___ our grandparents, and this year is no exception.', ['visit', 'are visiting', 'have visited', 'visited'], 0, '«Every summer» + «this year is no exception» (теперішнє) → регулярна дія → present simple.'],
  ['I ___ my homework yet, so I can’t come out.', ['didn’t finish', 'haven’t finished', 'don’t finish', 'am not finishing'], 1, '«yet» у запереченні → present perfect (British English).'],
]

const TIME_WORDS: Q[] = [
  ['I’ve known her ___ we were five years old.', ['for', 'since', 'ago', 'yet'], 1, 'since + момент, з якого почалося (we were five).'],
  ['They moved to Kyiv two years ___.', ['since', 'for', 'ago', 'already'], 2, 'ago стоїть ПІСЛЯ періоду і вживається з past simple: two years ago.'],
  ['Have you finished your essay ___?', ['already', 'yet', 'since', 'ago'], 1, 'yet — у кінці питання чи заперечення: Have you finished yet?'],
  ['She has ___ left — you’ve just missed her.', ['yet', 'already', 'ago', 'since'], 1, 'already — «вже» в ствердженні, між have і V3.'],
  ['We’ve been friends ___ more than ten years.', ['since', 'ago', 'for', 'yet'], 2, 'for + тривалість (more than ten years).'],
  ['He hasn’t called me ___ last Friday.', ['for', 'since', 'ago', 'already'], 1, 'since + точка відліку (last Friday).'],
  ['The museum opened over a hundred years ___.', ['ago', 'since', 'for', 'yet'], 0, '… years ago + past simple (opened).'],
  ['I haven’t seen him ___ ages.', ['since', 'ago', 'for', 'yet'], 2, 'for ages — «цілу вічність» (тривалість).'],
  ['“Is dinner ready?” “Not ___.”', ['already', 'yet', 'since', 'still'], 1, 'Not yet — «ще ні».'],
  ['It’s been three weeks ___ I last spoke to her.', ['for', 'ago', 'since', 'already'], 2, 'It’s been + період + since + past simple.'],
  ['She lived in London ___ five years before moving to Prague.', ['since', 'for', 'ago', 'yet'], 1, 'for + тривалість працює і з past simple, коли період завершився.'],
  ['I’ve ___ seen this film twice, so let’s watch something else.', ['yet', 'since', 'already', 'ago'], 2, 'already — «вже» (раніше, ніж очікували).'],
  ['How long ___ did the accident happen?', ['since', 'for', 'ago', 'yet'], 2, 'How long ago…? + past simple.'],
  ['Prices have doubled ___ 2015.', ['for', 'since', 'ago', 'during'], 1, 'since + рік.'],
  ['I ___ haven’t decided what to study at university.', ['yet', 'still', 'already', 'since'], 1, 'still стоїть ПЕРЕД haven’t: I still haven’t decided. (yet — у кінці: I haven’t decided yet.)'],
]

export const GRAMMAR: GrammarTopic[] = [
  {
    id: 'tense-map', week: 1,
    title: 'Tense map', ua: 'Карта часів: present simple / continuous / perfect vs past simple',
    rule: [
      { head: 'Present simple — habits & facts', ua: 'Звички, розклади, факти. Сигнали: usually, every day, always, never.', examples: ['She usually takes the bus.', 'Water boils at 100°C.'] },
      { head: 'Present continuous — now / temporary', ua: 'Відбувається зараз або тимчасово. Сигнали: now, at the moment, today, Look!', examples: ['Look! It’s snowing.', 'This week I’m working from home.'] },
      { head: 'Present perfect — past → now', ua: 'Минуле, пов’язане з теперішнім: досвід, результат, період до сьогодні. Сигнали: ever, never, already, yet, just, for, since, so far.', examples: ['I’ve been to Paris three times.', 'Prices have risen since January.'] },
      { head: 'Past simple — finished time', ua: 'Конкретний завершений час. Сигнали: yesterday, last…, … ago, in 2019, When…?', examples: ['We watched it last night.', 'She moved here in 2019.'] },
      { head: 'Scio trap', ua: 'Якщо в реченні є точний минулий час (last night, in 2019, ago) — тільки past simple. Якщо період ще триває (for/since + досі) — present perfect.', examples: ['✗ I have seen him yesterday.', '✓ I saw him yesterday.'] },
    ],
    items: qs('tense-map', 1, TENSES),
  },
  {
    id: 'time-words', week: 1,
    title: 'for · since · ago · already · yet', ua: 'Слова-сигнали часу',
    rule: [
      { head: 'for + period', ua: 'Тривалість: for two years, for ages, for a long time.', examples: ['We’ve been friends for ten years.'] },
      { head: 'since + starting point', ua: 'Точка відліку: since 2015, since Monday, since I was five.', examples: ['I’ve lived here since 2020.'] },
      { head: 'period + ago', ua: 'Скільки часу тому. Тільки past simple!', examples: ['They left two hours ago.'] },
      { head: 'already / yet / still', ua: 'already — «вже» (ствердження, посередині). yet — «вже?» / «ще не» (питання, заперечення, у кінці). still — «досі» (перед haven’t).', examples: ['She has already left.', 'Have you finished yet?', 'I still haven’t decided.'] },
    ],
    items: qs('time-words', 1, TIME_WORDS),
  },
  ...GRAMMAR_2,
]

export const grammarById = (id: string) => GRAMMAR.find((g) => g.id === id)
