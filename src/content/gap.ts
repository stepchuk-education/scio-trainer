import type { McqItem } from '../lib/items'

/**
 * GAP practice items (original, in the format of the real test).
 * gap_sentence_completion: choose the pair of words that best completes the sentence.
 * gap_odd_part: a short text split into parts A–D; one part does not fit the meaning/logic of the rest.
 */

type SC = [string, [string, string, string, string], 0 | 1 | 2 | 3, string]
const SENTENCE_COMPLETION: SC[] = [
  ['Although the new policy was meant to ___ traffic in the city centre, it actually ___ congestion on the surrounding roads.', ['reduce … increased', 'increase … reduced', 'reduce … eliminated', 'stop … prevented'], 0, '«Although» — контраст: мета (зменшити) ≠ результат (збільшила). Лише пара «reduce … increased» дає протилежність.'],
  ['The scientist’s theory was at first ___ by her colleagues, but later experiments ___ it, and she eventually received a major prize for her work.', ['praised … disproved', 'rejected … confirmed', 'ignored … weakened', 'accepted … questioned'], 1, '«but» + премія наприкінці: спершу відкинули, потім експерименти підтвердили.'],
  ['Because the museum’s collection is so ___, visitors are advised to ___ their visit carefully.', ['small … cancel', 'vast … plan', 'famous … postpone', 'old … forget'], 1, '«Because» — причина-наслідок: колекція величезна → візит треба спланувати.'],
  ['Far from being ___, the decision to close the factory was the result of months of careful ___.', ['sudden … planning', 'careful … thinking', 'expected … chaos', 'popular … protest'], 0, '«Far from being X» = «зовсім не X». Не раптове, а результат планування.'],
  ['The author’s style is often described as ___: she uses few words, but each one is chosen with great ___.', ['economical … care', 'elaborate … speed', 'wordy … attention', 'simple … carelessness'], 0, 'Двокрапка пояснює перше слово: мало слів = economical; ретельно обрані = with great care.'],
  ['Critics argued that the report was ___, as it ignored much of the evidence that ___ its conclusions.', ['thorough … supported', 'biased … contradicted', 'balanced … weakened', 'accurate … confirmed'], 1, 'Звіт ігнорував докази, що суперечать його висновкам → упереджений (biased).'],
  ['Despite the team’s ___ efforts, the rescue mission had to be ___ because of the storm.', ['tireless … abandoned', 'lazy … continued', 'heroic … completed', 'half-hearted … extended'], 0, '«Despite» + великі зусилля → але місію довелося припинити (abandoned).'],
  ['The medicine does not cure the disease; it merely ___ the symptoms, making the patient feel more ___.', ['worsens … ill', 'relieves … comfortable', 'hides … nervous', 'causes … relaxed'], 1, '«merely» — «лише» полегшує симптоми, не лікує. Пара має бути позитивною й логічною.'],
  ['Unlike his ___ older brother, who loved parties, Tom was ___ and preferred to spend evenings alone with a book.', ['outgoing … reserved', 'shy … sociable', 'quiet … talkative', 'lively … energetic'], 0, '«Unlike» — протиставлення: брат товариський (любив вечірки), Том — стриманий.'],
  ['The evidence was so ___ that even the most ___ members of the jury were convinced.', ['weak … trusting', 'overwhelming … sceptical', 'unclear … doubtful', 'limited … certain'], 1, '«even the most …» — навіть найбільш скептичних переконали, бо докази переконливі.'],
  ['As the city’s population ___, the demand for housing ___ sharply, pushing prices to record levels.', ['fell … rose', 'grew … increased', 'stayed the same … dropped', 'grew … decreased'], 1, 'Ціни на рекордному рівні → попит зріс, бо населення зросло.'],
  ['The professor’s lectures were notoriously ___; students often struggled to ___ his main points.', ['clear … miss', 'confusing … grasp', 'entertaining … forget', 'brief … repeat'], 1, '«notoriously» (сумнозвісно) + «struggled» → лекції заплутані, важко зрозуміти (grasp).'],
]

type OP = [string, [string, string, string, string], 0 | 1 | 2 | 3, string]
const ODD_PART: OP[] = [
  ['Honeybees', [
    'When a worker bee finds a good source of food, she returns to the hive and performs a “waggle dance”.',
    'The direction of the dance tells the other bees where the food is in relation to the sun.',
    'The length of the dance shows how far away the food is.',
    'Since the dance contains no information about distance, the bees must search at random once they leave the hive.',
  ], 3, 'D суперечить C: у C сказано, що тривалість танцю показує відстань.'],
  ['Teenagers and sleep', [
    'Teenagers need around eight to ten hours of sleep a night.',
    'However, many get much less, partly because their body clock shifts later during adolescence.',
    'As a result, they naturally feel sleepy earlier in the evening than adults do.',
    'Some schools have responded by starting lessons later in the morning.',
  ], 2, 'Якщо біологічний годинник зсувається пізніше (B), підлітки хочуть спати пізніше, а не раніше. C суперечить B.'],
  ['Trees in cities', [
    'Trees can lower temperatures in cities by several degrees.',
    'They provide shade and release water vapour through their leaves, which cools the air.',
    'For this reason, neighbourhoods with few trees tend to be noticeably cooler in summer.',
    'Many cities are now planting more trees to prepare for hotter summers.',
  ], 2, 'Логіка тексту: дерева охолоджують → райони з малою кількістю дерев мають бути спекотнішими, а не прохолоднішими.'],
  ['Bilingual children', [
    'Children who grow up with two languages often switch between them effortlessly.',
    'Researchers once believed that this would confuse children and slow their development.',
    'Recent studies, however, have confirmed these fears, showing that bilingual children fall behind their peers.',
    'In fact, bilingualism may even improve certain skills, such as focusing attention.',
  ], 2, '«however» і D («навіть покращує») показують, що побоювання НЕ підтвердилися. C суперечить логіці тексту.'],
  ['Coffee in Europe', [
    'Coffee was first drunk in Ethiopia and Yemen centuries ago.',
    'From there it spread to the Middle East and, by the 17th century, to Europe.',
    'The first European coffee houses quickly became places where people met to discuss news and politics.',
    'Because coffee reached Europe only in the 20th century, it played no part in its early social life.',
  ], 3, 'D суперечить B (кава прийшла в Європу в XVII ст.) і C (кав’ярні були місцями зустрічей).'],
  ['Working from home', [
    'Since 2020, millions of employees have started working from home at least part of the week.',
    'Many say they save time and money because they no longer have to commute.',
    'On the other hand, some feel isolated and miss contact with their colleagues.',
    'For this reason, almost nobody wants to work from home any more, and every company has returned to the office.',
  ], 3, 'D — надмірне узагальнення, що суперечить B (багато хто бачить переваги). Текст збалансований, D — ні.'],
  ['Plastic', [
    'Most plastic is made from oil and can take hundreds of years to break down.',
    'Recycling helps, but only a small proportion of plastic is actually recycled.',
    'Because plastic decomposes within a few weeks, it causes little long-term harm to the oceans.',
    'Scientists are therefore developing materials that break down much faster.',
  ], 2, 'C суперечить A (пластик розкладається сотні років). Також D («тому розробляють матеріали, що розкладаються швидше») не мав би сенсу.'],
  ['Exercise and the brain', [
    'Regular exercise benefits not only the body but also the brain.',
    'Studies show that people who exercise often have better memory and concentration.',
    'Exercise also increases the production of chemicals that improve mood.',
    'Surprisingly, these mental benefits appear only in professional athletes who train for several hours a day.',
  ], 3, 'B говорить про людей, які просто часто тренуються; D обмежує ефект лише професіоналами — суперечність.'],
]

export const GAP_ITEMS: McqItem[] = [
  ...SENTENCE_COMPLETION.map(([stem, options, answer, explain], i): McqItem => ({
    id: `gap-sc-${String(i + 1).padStart(2, '0')}`, type: 'gap_sentence_completion', week: 1, stem, options, answer, explain,
  })),
  ...ODD_PART.map(([title, parts, answer, explain], i): McqItem => ({
    id: `gap-op-${String(i + 1).padStart(2, '0')}`, type: 'gap_odd_part', week: 1,
    stem: 'Which part of the text does NOT fit the meaning of the rest?', passage: { title, parts },
    options: ['A', 'B', 'C', 'D'], answer, explain,
  })),
]
