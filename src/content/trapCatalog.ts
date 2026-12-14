/* All traps of the SCIO tests, by section (docs/traps-taxonomy.md, traps-gap.md, scio-uoe-gap-traps.md).
   A student sees only the sections of her own test(s). Examples are original, not taken from the tests.
   `code` is the tag used in the content (traps.ts) and in the teacher's analysis. */

/** A trap; its example (a real-test style question) lives in content/trapExamples.ts */
export interface TrapCard { code: string; en: string; ua: string; hunt: string }
export interface TrapSection { id: 'rl' | 'uoe' | 'gapv' | 'gapa'; exam: 'en' | 'gap'; title: string; ua: string; cards: TrapCard[] }

const RL: TrapCard[] = [
  { code: 'nm', en: 'Not mentioned', ua: 'Звучить логічно або загальновідомо, але в тексті цього не було.', hunt: 'Покажи пальцем речення, де це сказано. Не можеш — ✕.' },
  { code: 'op', en: 'Opposite', ua: 'Текст каже протилежне. Слова-перевертні: not, never, rarely, hardly, free, no longer.', hunt: 'Обведи слова-перевертні: not, never, rarely, hardly, free, no longer, few.' },
  { code: 'wd', en: 'Wrong detail', ua: 'Тема та сама, але одна деталь інша: хто? коли? скільки? чому?', hunt: 'Перевір хто? коли? скільки? чому? Одна інша деталь — і ✕.' },
  { code: 'ex', en: 'Too extreme', ua: 'all, only, never, completely, always — або «може» перетворилось на «точно».', hunt: 'Обведи all, only, never, always, completely, certain. Текст каже так само сильно?' },
  { code: 'ht', en: 'Half-true', ua: 'Одна частина варіанта правдива, інша — ні. Чим більше деталей, тим більше місць для помилки.', hunt: 'Розріж варіант на частини. Правильний — лише якщо правильна кожна частина.' },
  { code: 'ec', en: 'Echo', ua: 'Ті самі слова, що в тексті чи записі, але сенс інший. Правильна відповідь майже завжди сказана іншими словами.', hunt: 'Ті самі слова, що в тексті? Не викреслюй одразу — перевір двічі, чи це той самий сенс.' },
  { code: 'na', en: 'True, but not the answer', ua: 'Це справді є в тексті, але питання про інше.', hunt: 'Перечитай питання. Варіант правдивий — але чи відповідає саме на нього?' },
  { code: 'ce', en: 'Cause ↔ effect', ua: 'У тексті A → B, а у варіанті B → A; або «пов’язано» стало «спричиняє», а результат — «порадою».', hunt: 'Намалюй стрілку з тексту: що → до чого призвело. У варіанті стрілка в той самий бік?' },
  { code: 'ws', en: 'Who said it?', ua: 'Це думка іншої людини — або стара думка, яку текст виправляє.', hunt: 'Знайди ім’я в тексті і читай тільки цю людину. previously, used to, contrary to — сигнал старої думки.' },
]

const UOE: TrapCard[] = [
  { code: 'lk', en: 'Lookalike', ua: 'Чотири слова з однаковим початком чи звучанням — підходить лише одне.', hunt: 'Підстав кожне слово і переклади речення. Не обирай те, що «знайоме на вигляд».' },
  { code: 'co', en: 'Collocation', ua: 'Значення правильне, але слово «не дружить» із сусідом.', hunt: 'Вчи сталими парами: make history, take into account, set eyes on, strongly deny.' },
  { code: 'pr', en: 'Preposition', ua: 'Дієслово чи іменник правильні, а прийменник — ні.', hunt: 'Прийменник — частина слова: rise in, object to, deprive of, opposed to, good at.' },
  { code: 'cf', en: 'Connector + form', ua: 'Сполучник правильний за змістом, але після нього не та форма.', hunt: 'Подивись, що йде після пропуску: ціле речення → although / because / since; іменник чи -ing → despite / because of / due to.' },
  { code: 'vp', en: 'Verb pattern', ua: 'Після дієслова потрібна інша конструкція: to do / doing / done.', hunt: 'Вивчи дієслова з їхніми конструкціями: avoid doing, be used to doing, have sth done, be believed to have done.' },
  { code: 'ap', en: 'Active ↔ passive', ua: 'Час правильний, але стан не той.', hunt: 'Спитай: хто виконує дію — підмет чи над ним? The house… → hadn’t been cleaned.' },
  { code: 'tm', en: 'Tense marker', ua: 'Форма не підходить до слова-маркера часу.', hunt: 'Знайди маркер: since, for, by the time, ago, in the 90s, yet, already.' },
  { code: 'nr', en: 'Near meaning', ua: 'Синоніми за темою, але не в цьому контексті.', hunt: 'Підстав і перевір, чи речення означає те саме. Близьке ≠ однакове.' },
  { code: 'hp', en: 'Homophone', ua: 'Однаково звучить, по-різному пишеться і означає.', hunt: 'Прочитай слово очима, а не на слух: bear / bare, rise / raise, principal / principle.' },
  { code: 'gf', en: 'Wrong form', ua: 'Слово правильне, а форма — ні: which / who / that, much / more / most, неправильна форма дієслова.', hunt: 'Подивись на сусідів пропуску: хто це (людина чи річ)? порівнюємо чи підсилюємо? яка форма в цьому часі?' },
]

const GAPV: TrapCard[] = [
  { code: 'wl', en: 'Wrong link', ua: 'Аналогії: та сама тема, але зв’язок у парі інший.', hunt: 'Склади речення про ліву пару («Пекар робить хліб») і підстав праву. Речення має бути те саме.' },
  { code: 'of', en: 'Order flipped', ua: 'Аналогії: зв’язок правильний, але пару перевернули.', hunt: 'Порядок слів важливий: «A : B» ≠ «B : A». Перевір напрям у своєму реченні.' },
  { code: 'lo', en: 'Loud, not odd', ua: 'Зайва частина тексту — зазвичай тихе речення, що суперечить думці, а не найемоційніше.', hunt: 'Скажи головну думку одним реченням. Шукай речення, яке доводить протилежне (more ↔ less, twice).' },
  { code: 'ec', en: 'Echo (synonyms)', ua: 'Синонім + антонім: варіант підходить до теми речення, а не до значення слова.', hunt: 'Підстав варіант замість слова: зміст лишився той самий? Антонім — протилежне до синоніма, а не слово «з того ж поля».' },
  { code: 'ht', en: 'Half-true (gaps)', ua: 'Пропуски в реченні: одне слово з набору підходить, інше — ні.', hunt: 'Почни з легшого пропуску й викресли за ним; потім перевір кожне слово набору.' },
]

const GAPA: TrapCard[] = [
  { code: 'pd', en: 'Panic D', ua: 'Обирати «не можна визначити», коли величини насправді конкретні.', hunt: 'Обидві величини — конкретні числа? Тоді D неможлива: порахуй.' },
  { code: 'ha', en: 'Hidden assumption', ua: 'Додумана умова: числа цілі чи додатні, фігура «звичайна», всі фінішували.', hunt: 'Спробуй два випадки: інше число, від’ємне, дріб, інша форма. Відповіді різні → D.' },
  { code: 'sd', en: 'Solve vs decide', ua: 'Достатність даних: рахують відповідь замість «чи вистачає даних».', hunt: 'Окремо (1), окремо (2), потім разом. Та сама інформація в обох (сума і середнє) → вистачає кожного.' },
  { code: 'ln', en: 'Wrong line', ua: 'Графік чи таблиця: не та серія, рік, вісь чи одиниця.', hunt: 'Спершу назва, легенда, одиниці. Підкресли, яку саме серію питають.' },
  { code: 'pa', en: '% vs amount', ua: 'Відсоткова зміна ≠ зміна в штуках.', hunt: 'Питають «на скільки відсотків» чи «на скільки»? Ділимо на початкове значення.' },
  { code: 'pb', en: 'Percent base', ua: '«На 10 % більше» і «на 10 % менше» рахуються від різних величин.', hunt: 'Спитай: відсоток від чого? +25 %, а потім −20 % — повернення до початку.' },
  { code: 'av', en: 'Average trap', ua: 'Нове середнє рахують «на око», а не через суму.', hunt: 'Середнє × кількість = сума. Нова сума − стара сума = скільки додати.' },
  { code: 'bd', en: 'Boundary', ua: 'Межа: «щонайменше», «більше ніж», мінімум і максимум.', hunt: 'at least / no more than — межа входить; more than — ні. Для мін / макс перевір крайні випадки.' },
  { code: 'wq', en: 'Wrong question', ua: 'Логіка: плутають «мусить бути», «може бути», «суперечить умовам», «хто може».', hunt: 'Підкресли тип питання до того, як шукати відповідь.' },
  { code: 'cs', en: 'Calculation slip', ua: 'Хід думки правильний, але помилка в обчисленні — і саме таку відповідь вже чекає серед варіантів.', hunt: 'Прикинь відповідь на око до підрахунку. Потім підстав свою відповідь назад в умову.' },
]

export const TRAP_SECTIONS: TrapSection[] = [
  { id: 'rl', exam: 'en', title: 'Reading & Listening', ua: 'Як побудовані хибні варіанти в текстах і аудіо', cards: RL },
  { id: 'uoe', exam: 'en', title: 'Use of English', ua: 'Пропуски в текстах і реченнях (28–52)', cards: UOE },
  { id: 'gapv', exam: 'gap', title: 'GAP · Verbal', ua: 'Аналогії, синонім + антонім, пропуски, зайва частина. У текстах GAP — ті самі пастки, що в Reading', cards: GAPV },
  { id: 'gapa', exam: 'gap', title: 'GAP · Analytical', ua: 'Порівняння, достатність даних, графіки, задачі, логіка', cards: GAPA },
]

/** Which trap section an item type belongs to. */
export function trapSectionOf(type: string): TrapSection['id'] {
  if (type === 'grammar' || type === 'en_gap_text' || type === 'en_sentence_gap') return 'uoe'
  if (/^gap_(analogies|syn_ant|sentence_completion|odd_part)$/.test(type)) return 'gapv'
  if (/^gap_(compare|sufficiency|graphs|maths|word_problems|logic)$/.test(type)) return 'gapa'
  return 'rl' // texts and audio — GAP texts use the Reading traps too
}

/** The card for a trap code in the section of this item type (codes repeat across sections). */
export function trapCard(code: string, type: string): (TrapCard & { section: TrapSection['id'] }) | null {
  const sec = trapSectionOf(type)
  const card = cardIn(sec, code)
  return card ? { ...card, section: sec } : null
}

export const cardIn = (sec: TrapSection['id'], code: string) => TRAP_SECTIONS.find((x) => x.id === sec)?.cards.find((x) => x.code === code.split(':')[0]) ?? null
