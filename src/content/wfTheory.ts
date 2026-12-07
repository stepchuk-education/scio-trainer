import type { WfGroup } from './wordFormation'

/** Parts of speech used in the schemes (colours are consistent across the app). */
export type Pos = 'noun' | 'adj' | 'verb' | 'adv' | 'any'
export const POS_UI: Record<Pos, { en: string; ua: string; cls: string }> = {
  noun: { en: 'noun', ua: 'іменник', cls: 'bg-orange text-ink' },
  adj: { en: 'adjective', ua: 'прикметник', cls: 'bg-matcha text-ink' },
  verb: { en: 'verb', ua: 'дієслово', cls: 'bg-fg text-bg' },
  adv: { en: 'adverb', ua: 'прислівник', cls: 'bg-grey-300 text-ink' },
  any: { en: 'any', ua: 'будь-що', cls: 'border border-line' },
}

export type Origin = 'Germanic' | 'Latin' | 'French' | 'Greek' | 'Latin / French'

export interface AffixCard {
  affix: string
  from: Pos[]
  to: Pos
  meaning: string        // UA: what it adds to the meaning
  origin?: Origin
  analogy?: string       // UA: Ukrainian parallel / memory hook
  examples: Array<[string, string]> // [base, derived]
  note?: string          // UA: spelling or usage tip
}

export interface Theory {
  group: WfGroup
  title: string
  big: string            // UA: the one idea to remember
  cards: AffixCard[]
  rules?: Array<{ head: string; text: string; examples: Array<[string, string]> }>
  traps?: string[]
}

/** How to tell which part of speech the gap needs — shown on every theory page. */
export const SIGNALS: Array<{ pos: Pos; text: string; example: string }> = [
  { pos: 'noun', text: 'після a / an / the / my / his / this, перед of, після прикметника', example: 'the ___ of the bridge · a strong ___' },
  { pos: 'adj', text: 'після be / become / seem / feel, після very / so / too, перед іменником', example: 'She was very ___ · a ___ decision' },
  { pos: 'verb', text: 'після to, після will / can / must, після підмета', example: 'to ___ the road · They ___ the plan' },
  { pos: 'adv', text: 'описує дієслово або прикметник; найчастіше закінчення -ly', example: 'She answered ___ · ___ difficult' },
]

export const THEORY: Theory[] = [
  {
    group: 'noun', title: 'Noun suffixes',
    big: 'Ці суфікси роблять з дієслова чи прикметника назву процесу, результату або якості. Питання до слова: «що?»',
    cards: [
      { affix: '-tion / -sion / -ation', from: ['verb'], to: 'noun', meaning: 'процес або результат дії', origin: 'Latin / French', analogy: 'Українське «-ція»: organisation → організація, information → інформація. Якщо є «-ція» в українській — майже напевно -tion в англійській.', examples: [['inform', 'information'], ['decide', 'decision'], ['construct', 'construction']], note: '-de / -d → -sion (decide → decision, expand → expansion); -mit → -mission (permit → permission).' },
      { affix: '-ment', from: ['verb'], to: 'noun', meaning: 'результат або стан після дії', origin: 'French', analogy: 'Часто як українське «-ння»: achievement → досягнення, agreement → погодження, improvement → покращення.', examples: [['achieve', 'achievement'], ['improve', 'improvement'], ['assess', 'assessment']], note: 'Додається до цілого дієслова без змін (але argue → argument — e зникає).' },
      { affix: '-ness', from: ['adj'], to: 'noun', meaning: 'якість або стан («яким бути»)', origin: 'Germanic', analogy: 'Суфікс германського походження — тобто «свій», давній англійський, а не запозичений з латини. Тому він чіпляється майже до будь-якого короткого прикметника: tired → tiredness, kind → kindness.', examples: [['happy', 'happiness'], ['dark', 'darkness'], ['careless', 'carelessness']], note: 'y → i: happy → happiness. -ness легко «чіпляється» навіть до -less: carelessness.' },
      { affix: '-ity', from: ['adj'], to: 'noun', meaning: 'якість (абстрактне поняття)', origin: 'Latin / French', analogy: 'Як «-ість» у «вчених» словах: possibility → можливість, reality → реальність.', examples: [['diverse', 'diversity'], ['flexible', 'flexibility'], ['simple', 'simplicity']], note: 'Латинські прикметники: -able → -ability, -ible → -ibility, -ous → -osity (curious → curiosity), -e зникає.' },
      { affix: '-ance / -ence', from: ['verb', 'adj'], to: 'noun', meaning: 'дія, стан або якість', origin: 'French', analogy: 'Пари з прикметниками: -ant → -ance, -ent → -ence (important → importance, confident → confidence).', examples: [['perform', 'performance'], ['differ', 'difference'], ['confident', 'confidence']], note: 'Як вибрати a чи e? Подивись на прикметник: different → difference, distant → distance.' },
    ],
    rules: [{ head: '-ness чи -ity?', text: 'Коротке «рідне» англійське слово → -ness (kindness, darkness). Довге латинське (-able, -ible, -al, -ive, -ous) → -ity (possibility, activity, generosity).', examples: [['kind', 'kindness'], ['active', 'activity']] }],
    traps: ['Слово-пастка: relieve → relief (без суфікса, v → f), як believe → belief.', 'Множина: «The ___ for the job include…» → requirements (дієслово include без -s).'],
  },
  {
    group: 'adj', title: 'Adjective suffixes',
    big: 'Ці суфікси роблять з іменника чи дієслова ознаку предмета. Питання до слова: «який?»',
    cards: [
      { affix: '-ful', from: ['noun'], to: 'adj', meaning: 'повний чогось, має це', origin: 'Germanic', analogy: 'Пара з -less! care → careful (дбайливий) / careless (недбалий).', examples: [['care', 'careful'], ['harm', 'harmful'], ['use', 'useful']], note: 'Одна l у суфіксі: careful, beautiful.' },
      { affix: '-less', from: ['noun'], to: 'adj', meaning: 'без чогось', origin: 'Germanic', analogy: 'Як українське «без-»: hope → безнадійний (hopeless), flaw → бездоганний (flawless).', examples: [['hope', 'hopeless'], ['flaw', 'flawless'], ['effort', 'effortless']], note: 'Сенс речення негативний → часто -less.' },
      { affix: '-ous', from: ['noun'], to: 'adj', meaning: 'має якість, сповнений', origin: 'French', analogy: 'Чіткого українського суфікса тут немає — запам’ятай значення: danger → dangerous («сповнений небезпеки»), fame → famous.', examples: [['danger', 'dangerous'], ['fury', 'furious'], ['humour', 'humorous']], note: 'y → i (fury → furious); -our → -or (humour → humorous); anxiety → anxious.' },
      { affix: '-ive', from: ['verb', 'noun'], to: 'adj', meaning: 'схильний до дії, має здатність', origin: 'Latin', analogy: 'Як «-ивний»: creative — креативний, active — активний, impressive.', examples: [['create', 'creative'], ['persuade', 'persuasive'], ['destroy', 'destructive']], note: '-de → -sive (decide → decisive), destroy → destructive (латинська основа).' },
      { affix: '-able / -ible', from: ['verb'], to: 'adj', meaning: 'який можна (зробити)', origin: 'Latin', analogy: 'Іноді як «-абельний»: readable → читабельний, comfortable → комфортабельний.', examples: [['read', 'readable'], ['rely', 'reliable'], ['compare', 'comparable']], note: 'Від цілого англійського слова → зазвичай -able. -ible — з латинськими основами (visible, flexible, possible).' },
      { affix: '-al', from: ['noun'], to: 'adj', meaning: 'пов’язаний з чимось', origin: 'Latin', analogy: 'Як «-альний»: national — національний, cultural — культурний.', examples: [['nation', 'national'], ['theory', 'theoretical'], ['practice', 'practical']], note: '-y / -ce → -ical (history → historical, practice → practical).' },
    ],
    traps: ['-ed чи -ing? Людина відчуває → -ed (bored, impressed); річ викликає почуття → -ing (boring, impressive).', 'sensitive (чутливий) ≠ sensible (розсудливий).'],
  },
  {
    group: 'neg', title: 'Negative prefixes',
    big: 'Префікс змінює значення на протилежне, але частину мови НЕ змінює. Якщо зміст речення негативний — шукай префікс.',
    cards: [
      { affix: 'un-', from: ['adj', 'verb'], to: 'any', meaning: 'не-, протилежне', origin: 'Germanic', analogy: 'Найчастіший «не-». Особливо з -able, -ed, -ing: unacceptable, unexpected, unconvincing.', examples: [['fair', 'unfair'], ['suitable', 'unsuitable'], ['realistic', 'unrealistic']] },
      { affix: 'in-', from: ['adj'], to: 'any', meaning: 'не- (зі словами латинського походження)', origin: 'Latin', analogy: 'Як у «некоректний»: incorrect, inconsistent, incompatible.', examples: [['correct', 'incorrect'], ['tolerant', 'intolerant'], ['finite', 'infinite']] },
      { affix: 'im- / il- / ir-', from: ['adj'], to: 'any', meaning: 'той самий in-, але підлаштований під звук', origin: 'Latin', analogy: 'Спробуй вимовити «inpossible» — незручно. Тому перед p / b / m → im-, перед l → il-, перед r → ir-.', examples: [['possible', 'impossible'], ['legal', 'illegal'], ['responsible', 'irresponsible']], note: 'Звідси подвоєні літери: illegal, irregular, immature.' },
      { affix: 'dis-', from: ['verb', 'adj', 'noun'], to: 'any', meaning: 'протилежне / скасувати дію', origin: 'Latin', analogy: 'agree → disagree (погоджуватися → не погоджуватися), appear → disappear (з’явитися → зникнути).', examples: [['agree', 'disagree'], ['satisfied', 'dissatisfied'], ['approve', 'disapproval']] },
      { affix: 'mis-', from: ['verb'], to: 'any', meaning: 'НЕПРАВИЛЬНО, погано (а не «не»!)', origin: 'Germanic', analogy: 'misunderstand — зрозуміти неправильно (а не «не зрозуміти»).', examples: [['understand', 'misunderstood'], ['lead', 'misleading'], ['take', 'mistook']], note: 'Зберігай час дієслова: mistake → mistook, mislead → misled.' },
    ],
    traps: ['Префікс + суфікс разом: suit → unsuitable, approve → disapproval, experience → inexperienced.'],
  },
  {
    group: 'verb', title: 'Verb-forming affixes',
    big: 'Ці афікси роблять з прикметника чи іменника дію. Питання: «що робити?» Зазвичай значення — «зробити більш X».',
    cards: [
      { affix: '-en', from: ['adj', 'noun'], to: 'verb', meaning: 'зробити більш X', origin: 'Germanic', analogy: 'wide (широкий) → widen (розширити), short → shorten (скоротити).', examples: [['wide', 'widen'], ['strong', 'strengthen'], ['weak', 'weaken']], note: 'strong → strength → strengthen (через іменник).' },
      { affix: 'en-', from: ['adj', 'noun'], to: 'verb', meaning: 'зробити / вкласти в стан', origin: 'French', analogy: 'able → enable (уможливити), courage → encourage (підбадьорити).', examples: [['able', 'enable'], ['courage', 'encourage'], ['danger', 'endanger']] },
      { affix: '-ise / -ize', from: ['adj', 'noun'], to: 'verb', meaning: 'перетворити, зробити таким', origin: 'Greek', analogy: 'Як «-изувати»: modernise — модернізувати, minimise — мінімізувати.', examples: [['modern', 'modernise'], ['real', 'realise'], ['minimum', 'minimise']], note: 'Обидва написання правильні: British -ise, American -ize.' },
      { affix: '-ify', from: ['adj', 'noun'], to: 'verb', meaning: 'зробити таким', origin: 'Latin', analogy: 'Як «-фікувати»: identify → ідентифікувати, classify → класифікувати.', examples: [['simple', 'simplify'], ['clear', 'clarify'], ['identity', 'identify']] },
      { affix: 're- / over- / under-', from: ['verb'], to: 'verb', meaning: 're- = знову · over- = занадто · under- = недостатньо', origin: 'Latin', analogy: 'rethink — переосмислити; overreact — перебільшено реагувати; underestimate — недооцінити.', examples: [['think', 'rethink'], ['react', 'overreacting'], ['estimate', 'underestimate']] },
    ],
  },
  {
    group: 'mixed', title: 'Word families',
    big: 'Одне слово — ціла родина: іменник, прикметник, дієслово, прислівник. Спершу визнач частину мови за сигналами, потім обери форму.',
    cards: [
      { affix: 'succeed', from: ['verb'], to: 'any', meaning: 'success (n) · successful (adj) · successfully (adv)', examples: [['succeed', 'success'], ['success', 'successful'], ['successful', 'successfully']] },
      { affix: 'decide', from: ['verb'], to: 'any', meaning: 'decision (n) · decisive (adj) · decisively (adv)', examples: [['decide', 'decision'], ['decide', 'decisive']] },
      { affix: 'create', from: ['verb'], to: 'any', meaning: 'creation / creator (n) · creative (adj) · creatively (adv)', examples: [['create', 'creation'], ['create', 'creative']] },
      { affix: 'strong', from: ['adj'], to: 'any', meaning: 'strength (n) · strengthen (v) · strongly (adv)', examples: [['strong', 'strength'], ['strength', 'strengthen']] },
      { affix: '-ly', from: ['adj'], to: 'adv', meaning: 'як? яким чином?', origin: 'Germanic', analogy: 'Як «-о»: quick → швидко (quickly), happy → щасливо (happily).', examples: [['quiet', 'quietly'], ['happy', 'happily'], ['dramatic', 'dramatically']], note: '-ic → -ically: dramatic → dramatically.' },
      { affix: '-er / -ist', from: ['verb', 'noun'], to: 'noun', meaning: 'людина, яка це робить / професія', analogy: 'teach → teacher, journal → journalist.', examples: [['teach', 'teacher'], ['journal', 'journalist']] },
    ],
  },
  {
    group: 'spelling', title: 'Spelling changes',
    big: 'Більшість помилок у 53–60 — не в суфіксі, а в написанні. П’ять правил закривають майже всі випадки.',
    cards: [],
    rules: [
      { head: '1 · Німе -e зникає перед голосною', text: 'Перед суфіксом на голосну (-ion, -ity, -ive, -able, -ous) кінцеве e зникає. Перед приголосною (-ment, -ful, -ness) — лишається.', examples: [['create', 'creative'], ['use', 'useful'], ['argue', 'argument']] },
      { head: '2 · y → i', text: 'Приголосна + y → i перед суфіксом (але не перед -ing).', examples: [['happy', 'happiness'], ['easy', 'easily'], ['marry', 'marriage']] },
      { head: '3 · Подвоєння', text: 'Наголос на останньому складі + приголосна → подвоюємо: begin → beginning, occur → occurrence. Якщо наголос зміщується — не подвоюємо: refer → reference.', examples: [['begin', 'beginning'], ['occur', 'occurrence'], ['refer', 'reference']] },
      { head: '4 · Голосна змінюється', text: 'Деякі слова змінюють голосну всередині — їх треба просто запам’ятати.', examples: [['pronounce', 'pronunciation'], ['maintain', 'maintenance'], ['curious', 'curiosity']] },
      { head: '5 · Приголосна змінюється', text: 'd / de → s, t → ss, b → p, ve → f / pt.', examples: [['decide', 'decision'], ['permit', 'permission'], ['describe', 'description']] },
    ],
    traps: ['British і American — обидва правильні: fulfilment / fulfillment, judgement / judgment, enrolment / enrollment, -ise / -ize.', 'true → truly, whole → wholly, deep → depth, long → length.'],
  },
  {
    group: 'real', title: '53–60 strategy',
    big: 'Q53–60 без штрафу: порожнє поле — втрачений бал. Алгоритм на кожне речення — 20 секунд.',
    cards: [],
    rules: [
      { head: '1 · Прочитай усе речення', text: 'Не тільки слово перед пропуском — сенс визначає, чи потрібне заперечення.', examples: [] },
      { head: '2 · Визнач частину мови', text: 'a / the / of → іменник · be / very → прикметник · to / will → дієслово · описує дію → прислівник.', examples: [] },
      { head: '3 · Позитив чи негатив?', text: 'Якщо зміст негативний (nobody believed him, it was a mistake) — шукай префікс un- / in- / dis- / mis- або -less.', examples: [['convince', 'unconvincing'], ['power', 'powerless']] },
      { head: '4 · Граматична форма', text: 'Множина (-s), минулий час (-ed), -ing після прийменника.', examples: [['donate', 'donations'], ['lead', 'misleading']] },
      { head: '5 · Перевір написання — і ВПИШИ', text: 'Навіть якщо не впевнена: часткова здогадка часто правильна, а штрафу немає.', examples: [] },
    ],
  },
]

export const theoryOf = (g: WfGroup) => THEORY.find((t) => t.group === g)
