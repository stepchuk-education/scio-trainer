/* ─────────────────────────── Test secrets ───────────────────────────
   Short strategy lessons: HOW to do a task type, before practising it.
   Each one is a schematic list of steps + an example + the typical trap.
   `week`: a secret opens in the first week its tasks are in the plan, so every task
   she does already has its explanation.
   Text formatting (ui/Explain): «…» → highlight, English words → bold, → → orange arrow. */

export interface Secret {
  id: string
  /** 'all' = general strategy for both tests */
  exam: 'en' | 'gap' | 'all'
  /** task types this secret is for (its intro is shown before these trainers) */
  types: string[]
  week?: number
  title: string
  ua: string
  /** the one thing to remember */
  idea: string
  steps: Array<{ h: string; t: string }>
  example?: { label: string; lines: string[] }
  trap?: string
}

export const SECRETS: Secret[] = [
  /* ───────── general: week 1 ───────── */
  {
    id: 'penalty', exam: 'all', types: [], week: 1,
    title: 'The −⅓ rule', ua: 'Штраф: коли відповідати, а коли пропустити',
    idea: 'Правильно «+1», неправильно «−⅓», пусто «0». Кожна помилка забирає бал, тому ~~відповідай лише тоді, коли щось викреслила~~.',
    steps: [
      { h: '0 crossed out → pass', t: 'Нічого не викреслила — пропусти. Відповідь без викреслювання — це вгадування.' },
      { h: '1 crossed out → favourite?', t: 'Викреслила одну — є фаворит серед трьох? Відповідай. Немає — пропусти. (Математика: навіть із одним ✕ відповідь у середньому вже трохи в плюсі.)' },
      { h: '2 crossed out → bet 50/50', t: 'Лишилось дві — шанси 50/50. Сміливо обирай.' },
      { h: '3 crossed out → answer', t: 'Лишилась одна — це твоя відповідь, жодних вагань.' },
      { h: '53–60 → never empty', t: 'Словотвір без штрафу: пусте поле = втрачений бал. Пиши завжди, навіть здогадку.' },
    ],
    example: { label: 'Як це звучить у голові', lines: [
      '==0 викреслено== → ~~pass~~',
      '==1 викреслено== → ~~favourite? є — відповідай, ні — pass~~',
      '==2 викреслено== → ~~bet 50/50~~',
      '==3 викреслено== → ~~answer~~',
    ] },
    trap: 'Відповідати на все підряд «бо раптом вгадаю». Без викреслювання помилка коштує ⅓ бала, а пропуск — нуль.',
  },
  {
    id: 'cross', exam: 'all', types: [], week: 1,
    title: 'Cross it out', ua: 'Викреслюй — і називай причину',
    idea: 'Не шукай одразу правильну — полюй на неправильні. ~~Одна причина = один ✕~~.',
    steps: [
      { h: 'Read all four', t: 'Прочитай усі 4 варіанти до кінця, навіть якщо перший здається правильним.' },
      { h: 'One reason = one ✕', t: 'Для кожного ✕ назви причину — одну з пасток (Not mentioned, Opposite, Too extreme…). Немає причини — не викреслюй.' },
      { h: 'Compare what is left', t: 'Між двома, що лишились, шукай різницю: що саме сказано в тексті чи в записі?' },
      { h: 'Count your ✕', t: 'Скільки викреслила — стільки й рішення: правило −⅓ (0 — pass, 1 — favourite?, 2 — bet, 3 — answer).' },
      { h: 'In the app: ✕', t: 'Кнопка ✕ біля варіанта. Після помилки застосунок покаже, яка це була пастка.' },
    ],
    trap: 'Незнайоме слово ≠ неправильний варіант. Не викреслюй тільки тому, що не знаєш слова.',
  },
  {
    id: 'time', exam: 'all', types: [], week: 2,
    title: 'Time budget', ua: 'Час: не застрягати',
    idea: 'Англійська: 60 питань за 60 хв. GAP: 54 за 80 хв. Одне важке питання не варте трьох легких.',
    steps: [
      { h: '90 seconds rule', t: 'Думаєш понад 90 секунд → постав позначку, переходь далі, повернися в кінці.' },
      { h: 'Easy first', t: 'Легкі бали спершу: у GAP довгі задачі можна лишити на другий прохід.' },
      { h: 'Last 3 minutes', t: 'За 3 хвилини до кінця: заповни всі поля 53–60 і переглянь позначки, де щось викреслила.' },
    ],
  },

  /* ───────── English ───────── */
  {
    id: 'listening', exam: 'en', types: ['en_listening'], week: 1,
    title: 'Questions first, then listen', ua: 'Аудіювання: спершу питання',
    idea: 'Спершу питання — потім слухай. На іспиті запис часто починається одразу, тому вчимося читати швидко й лише те, що потрібно.',
    steps: [
      { h: 'Is there time? Read everything', t: 'Якщо перед записом є пауза — прочитай питання й варіанти.' },
      { h: 'Audio already playing? Stems only', t: 'Якщо запис уже звучить — пробіжи очима лише ==самі питання==, а не варіанти. Варіанти зараз ~~відволікають~~: читаючи їх, легко пропустити важливе в записі.' },
      { h: 'Key words', t: 'У питанні знайди, що саме питають: who? when? why? how much? — час, причину, почуття, місце.' },
      { h: '1st listening: only ✕', t: 'Перше прослуховування: тільки викреслюй те, що точно ні — з причиною.' },
      { h: '2nd listening: choose', t: 'Друге: обирай серед тих, що лишились, — шукай близнюка того, що чуєш.' },
    ],
  },
  {
    id: 'paraphrase', exam: 'en', types: ['en_listening', 'en_long_text', 'en_short_texts'], week: 1,
    title: 'Find the twin', ua: 'Перефразування: шукай «близнюка»',
    idea: 'Правильна відповідь — «близнюк» речення з тексту: ~~той самий зміст, зазвичай іншими словами~~.',
    steps: [
      { h: 'Read the question', t: 'Підкресли, що саме питають: ключову думку.' },
      { h: 'Predict', t: 'Як ще можна це сказати? Подумай про відповідь своїми словами, ще до варіантів.' },
      { h: 'Find the twin', t: 'Знайди в тексті місце з тим самим змістом — і варіант, який каже те саме.' },
      { h: 'Check every piece', t: 'Близнюк збігається повністю: хто, що, коли, наскільки. Одна деталь інша — це вже не близнюк.' },
    ],
    example: { label: 'Як будуються близнюки', lines: [
      'Synonym: ==begin== → ~~start~~',
      'Opposite + not: ==cheap== → ~~not expensive~~',
      'New part of speech: ==decide== → ~~make a decision~~',
      'Active ↔ passive: ==scientists did it== → ~~it was done~~',
      'General ↔ specific: ==dogs and cats== → ~~pets~~',
      'Numbers & time: ==a decade, twice== → ~~ten years, on two occasions~~',
    ] },
  },
  {
    id: 'reading-long', exam: 'en', types: ['en_long_text'], week: 1,
    title: 'Questions first, then the text', ua: 'Довгий текст: спершу питання',
    idea: 'Спершу питання (без варіантів), потім текст. Питання йдуть у тому ж порядку, що й текст.',
    steps: [
      { h: 'Read the questions', t: 'Пробіжи всі питання: знатимеш, що шукати.' },
      { h: 'Text order', t: 'Відповідь на питання 2 стоїть у тексті після відповіді на питання 1.' },
      { h: 'Find the place', t: 'Знайди абзац за ключовим словом або його синонімом.' },
      { h: 'Read closely there', t: 'Уважно прочитай 2–3 речення навколо, тоді дивись варіанти і викреслюй.' },
      { h: 'Then cross out', t: 'Тепер варіанти: викреслюй з причиною (Cross it out), шукай близнюка (Find the twin).' },
    ],
  },
  {
    id: 'short-texts', exam: 'en', types: ['en_short_texts'], week: 1,
    title: 'Only what is certain', ua: 'Короткі тексти: що випливає напевно',
    idea: 'У Reading 2 питають, що можна вивести з тексту ~~з певністю~~. Правильне — лише те, що 100 % випливає з тексту. «Мабуть», «логічно», «зазвичай так буває» — ні.',
    steps: [
      { h: 'Read the text first', t: 'Текст короткий: прочитай його повністю й знайди головне твердження — про що він насправді.' },
      { h: 'One statement at a time', t: 'Якщо є твердження 1, 2, 3 — оціни кожне окремо: так / ні / не сказано. Тільки потім дивись на комбінації.' },
      { h: 'The certainty test', t: 'Спитай себе: чи може текст бути правдою, а цей варіант — ні? Якщо може — варіант не «напевно».' },
      { h: '“None” is a real answer', t: 'Варіант «none» / «жодне» — не пастка, а часта правильна відповідь у справжньому тесті.' },
    ],
    example: { label: 'Як це звучить', lines: [
      'Текст: ==Most== residents voted for the new park.',
      '✓ ~~Some~~ residents supported the park. (most → some: напевно правда)',
      '✗ ~~All~~ residents wanted the park. (most ≠ all)',
      '✗ The park ~~will be built~~ next year. (логічно, але в тексті цього немає)',
    ] },
  },
  {
    id: 'gap-text', exam: 'en', types: ['en_gap_text'], week: 1,
    title: 'Grammar fit first', ua: 'Текст із пропусками: спершу граматика',
    idea: 'Спершу перевір, що підходить граматично, і лише потім думай про зміст.',
    steps: [
      { h: 'Whole sentence', t: 'Прочитай усе речення, а не тільки слова біля пропуску.' },
      { h: 'Which form?', t: 'Після «a/the» → іменник; після «has/have» → 3-тя форма; після «to» → дієслово; «more ___ than» → прикметник. Після сполучника: речення чи «-ing» / іменник? І хто виконує дію — підмет чи над ним її виконують (пасив)?' },
      { h: 'Cross out by grammar', t: 'Варіанти, що не підходять за формою, викреслюй одразу, навіть не перекладаючи. Причину називай пасткою Use of English (Traps).' },
      { h: 'Then meaning', t: 'З тих, що лишилися, вибери за змістом і прочитай речення з відповіддю ще раз.' },
    ],
    example: { label: 'Приклад', lines: [
      'She ==has== ___ in London since 2019.',
      'A live   B ==lived==   C living   D lives',
      '==has== + 3-тя форма → B. ~~Інші викреслюємо за граматикою, навіть не перекладаючи.~~',
    ] },
  },
  {
    id: 'sentence-gap', exam: 'en', types: ['en_sentence_gap'], week: 7,
    title: 'Look around the gap', ua: 'Пропуск у реченні: сусідні слова',
    idea: 'Відповідь підказують слова поруч: прийменник після пропуску, стійкі вирази.',
    steps: [
      { h: 'Preposition after', t: 'Подивись, який прийменник іде після пропуску: «depend on», «interested in», «good at».' },
      { h: 'Fixed phrases', t: '«make a decision», «do homework», «take part in»: такі пари треба знати, їх і перевіряють.' },
      { h: 'Phrasal verbs', t: '«give up» (кинути), «look after» (доглядати), «put off» (відкласти). Значення не виводиться зі слів, вчи як нове слово.' },
      { h: 'Say it whole', t: 'Підстав кожен варіант і прочитай усе речення вголос (подумки). «Звучить» лише одна стала пара. Схоже на вигляд слово — ще не правильне (Traps → Lookalike).' },
    ],
  },
  {
    id: 'wf-strategy', exam: 'en', types: ['en_word_formation'], week: 1,
    title: '53–60: free points', ua: 'Словотвір: 8 балів без ризику',
    idea: 'Тут немає штрафу. Спершу визнач частину мови, потім добери суфікс.',
    steps: [
      { h: 'Always write', t: 'Ніколи не лишай поле порожнім: здогадка нічого не коштує.' },
      { h: 'Which part of speech?', t: 'Після «a/the/my» → іменник; після «very/be» → прикметник; після «to/will» → дієслово; біля дієслова → прислівник «-ly».' },
      { h: 'Meaning: not?', t: 'Зміст негативний? Потрібен префікс «un-», «in-», «dis-», «im-».' },
      { h: 'Endings', t: 'Множина «-s»? Минулий час «-ed»? Перевір, чи речення цього вимагає.' },
      { h: 'Spelling', t: 'Перевір літери, що зникають: explain → explanation, happy → happiness.' },
      { h: 'Build the family', t: 'Не знаєш слова? Збери його з кореня: значення суфікса (-ness = якість, -ise = робити, -less = без) + префікса (un- = не, mis- = неправильно, re- = знову). У тесті часто два кроки одразу: un + steady + ly → unsteadily.' },
    ],
  },

  /* ───────── GAP ───────── */
  {
    id: 'gap-sentence', exam: 'gap', types: ['gap_sentence_completion'], week: 1,
    title: 'Find the signal word', ua: 'Пропуски в реченні: слово-сигнал',
    idea: 'Сполучник показує напрям думки: так само, протилежне чи причина.',
    steps: [
      { h: 'Signal words', t: '«although, but, however» → протилежне; «because, so, therefore» → причина/наслідок; «and, also» → той самий напрям.' },
      { h: 'Predict', t: 'До варіантів спробуй сама: яке слово сюди просилося б? Позитивне чи негативне?' },
      { h: 'Two gaps', t: 'Два-три пропуски: почни з легшого, викресли варіанти, де він не підходить. Потім перевір кожне слово набору: один «зайвий» — і весь варіант хибний.' },
    ],
    example: { label: 'Приклад', lines: [
      '==Although== the task looked ___, it ==took hours==.',
      '==Although== → протилежне до ==took hours== → ~~easy / simple~~',
    ] },
  },
  {
    id: 'gap-odd', exam: 'gap', types: ['gap_odd_part'], week: 1,
    title: 'The part that doesn’t belong', ua: 'Зайва частина тексту',
    idea: 'Знайди лінію думки тексту. Зайва частина говорить про інше або ламає логіку.',
    steps: [
      { h: 'Read it all', t: 'Прочитай увесь текст: про що він, яка головна думка?' },
      { h: 'One-line summary', t: 'Скажи головну думку тексту одним реченням. Зайва частина — та, що їй суперечить або доводить протилежне. Часто це тихе речення з одним «перевернутим» словом (more / less, twice), а не найемоційніше.' },
      { h: 'Check the links', t: 'Подивись на «this, it, however, therefore» до і після: чи вони з’єднуються?' },
      { h: 'Read without it', t: 'Прочитай текст без підозрілої частини. Якщо читається гладко, ти знайшла її.' },
    ],
  },
  {
    id: 'analogies', exam: 'gap', types: ['gap_analogies'], week: 2,
    title: 'Make a sentence about the pair', ua: 'Аналогії: речення-зв’язок',
    idea: 'Опиши зв’язок пари одним реченням і перевір його на кожному варіанті.',
    steps: [
      { h: 'Sentence', t: '«pen : write» → «A pen is a tool for writing». Тепер підстав кожен варіант.' },
      { h: 'Relation types', t: 'частина–ціле, інструмент–дія, ступінь (warm → hot), протилежність, працівник–місце, причина–наслідок.' },
      { h: 'Too many fit?', t: 'Підходять два варіанти? Зроби речення точнішим.' },
      { h: 'Order matters', t: '«A : B» ≠ «B : A». Перевір, що порядок у варіанті той самий.' },
    ],
  },
  {
    id: 'syn-ant', exam: 'gap', types: ['gap_syn_ant'], week: 2,
    title: 'Both parts must be right', ua: 'Синонім + антонім',
    idea: 'Бал дають, лише якщо правильні обидві частини. Почни з тієї, у якій впевнена.',
    steps: [
      { h: 'Sure part first', t: 'Знайди спершу ту частину (синонім або антонім), яку знаєш точно.' },
      { h: 'Cross out', t: 'Викресли варіанти, де ця частина неправильна, і другу шукай серед решти.' },
      { h: 'Same part of speech', t: 'Синонім і антонім мають бути тією ж частиною мови, що й слово.' },
      { h: 'Put it in the sentence', t: 'Підстав варіант замість підкресленого слова: зміст речення лишився той самий? Значення беремо саме в цьому реченні, а не «тему» речення.' },
      { h: 'Antonym via synonym', t: 'Спершу знайди синонім, а потім — протилежне саме до нього. Слово «з того ж поля» (cautious → hesitant) — не антонім.' },
    ],
  },
  {
    id: 'gap-reading', exam: 'gap', types: ['gap_short_texts', 'gap_long_text'], week: 3,
    title: 'Only what the text says', ua: 'Тексти в GAP: тільки текст',
    idea: 'Відповідай лише на основі тексту, навіть якщо знаєш про тему більше.',
    steps: [
      { h: 'Question first', t: 'Спершу питання, потім текст: знаєш, що шукати.' },
      { h: 'Text order', t: 'Питання йдуть за порядком тексту.' },
      { h: '«Must be true»', t: '«Що випливає з тексту»: тільки те, що точно сказано, без додумування.' },
      { h: 'One statement at a time', t: 'Оцінюй кожне твердження окремо: так / ні / не сказано. Тест на певність: чи може текст бути правдою, а варіант — ні? Тоді ✕ (Traps → Reading).' },
    ],
  },
  {
    id: 'compare', exam: 'gap', types: ['gap_compare'], week: 3,
    title: 'Try two cases', ua: 'Порівняння величин: спробуй два випадки',
    idea: '4 сталі відповіді: A більше, B більше, рівні, не можна визначити. Перевір «незручні» числа.',
    steps: [
      { h: 'Simplify', t: 'Не рахуй до кінця: спрости обидві сторони однаково.' },
      { h: 'Try 0, 1, −1, ½', t: 'Якщо є змінна, підстав 0, 1, −1, ½ і велике число.' },
      { h: 'Different results?', t: 'Для різних чисел відповідь різна → «не можна визначити».' },
      { h: 'Fixed values? Calculate', t: 'Якщо обидві величини — конкретні числа (кути квадрата, середнє заданих чисел), відповідь «не можна визначити» неможлива: порахуй.' },
      { h: 'Don’t add facts', t: 'Чи можуть числа бути від’ємними, дробовими, фігура — будь-якої форми? Якщо умова цього не забороняє — підстав такий випадок.' },
      { h: 'Remember the 4', t: 'Ці 4 відповіді завжди ті самі: читай лише самі величини.' },
    ],
    example: { label: 'Приклад', lines: [
      'A: x²    B: x',
      'x = ==2== → A більше;  x = ==½== → B більше',
      'Результати різні → ~~не можна визначити~~',
    ] },
  },
  {
    id: 'sufficiency', exam: 'gap', types: ['gap_sufficiency'], week: 4,
    title: 'Don’t solve, decide', ua: 'Достатньо даних?',
    idea: 'Не треба знаходити відповідь, лише вирішити, чи можна її знайти однозначно.',
    steps: [
      { h: 'Statement 1 alone', t: 'Чи вистачає тільки першого?' },
      { h: 'Statement 2 alone', t: 'Чи вистачає тільки другого?' },
      { h: 'Together', t: 'Якщо окремо ні, то чи вистачає обох разом?' },
      { h: 'Unique answer', t: '«Достатньо» = відповідь одна. Два можливі значення = не достатньо.' },
      { h: 'Same info twice?', t: 'Сума і середнє, «удвічі більше» і частка — часто це та сама інформація. Тоді вистачає кожного твердження окремо.' },
    ],
  },
  {
    // for students weak in maths: most points are lost on the words of the question, not on the calculation
    id: 'maths-words', exam: 'gap', types: ['gap_maths', 'gap_word_problems', 'gap_compare', 'gap_sufficiency', 'gap_graphs'], week: 5,
    title: 'Read the maths English', ua: 'Математика GAP: спершу зрозумій англійську умови',
    idea: 'Більшість балів у математиці GAP губиться не на рахунку, а на словах умови. Переклади питання — і половина роботи зроблена.',
    steps: [
      { h: 'What is asked?', t: 'Підкресли останнє речення: sum, difference, total, average, how many MORE? Відповідай саме на нього.' },
      { h: 'Small words, big trap', t: '«more than 5» — без 5; «at least 5» — з 5; «at most 5» — 5 і менше. «twice as many» — удвічі більше, «half» — половина.' },
      { h: '% of what?', t: '«20% of 50» = 10. «increased by 20%» — додай 20%. «increased to 120» — нове число вже 120.' },
      { h: 'per = за кожен', t: '«3 euros per kilo», «60 km per hour»: ділимо на одиницю. Перевір одиниці до розрахунку.' },
      { h: 'Can’t solve? Estimate or skip', t: 'Оціни приблизно й викресли неможливі варіанти. Не знаєш взагалі — пропусти: неправильна відповідь коштує −⅓.' },
    ],
    example: { label: 'Приклад', lines: [
      'There are ==twice as many== girls as boys. There are 12 boys.',
      'How many students are there ==in total==?',
      '12 × 2 = 24 girls → 24 + 12 = ~~36~~',
    ] },
  },
  {
    id: 'graphs', exam: 'gap', types: ['gap_graphs'], week: 5,
    title: 'Axes and units first', ua: 'Графіки: спершу осі й одиниці',
    idea: 'Перш ніж читати числа, подивись на назву, осі, одиниці й легенду.',
    steps: [
      { h: 'Title & legend', t: 'Про що графік? Що означає кожен колір?' },
      { h: 'Units', t: 'Тисячі? Відсотки? Мільйони? Від цього залежить відповідь.' },
      { h: '% vs number', t: 'Зростання у відсотках ≠ зростання в штуках. Перевір, що питають.' },
      { h: 'Estimate', t: 'Часто досить оцінки: викресли варіанти, що явно не підходять.' },
    ],
  },
  {
    id: 'maths', exam: 'gap', types: ['gap_maths', 'gap_word_problems'], week: 6,
    title: 'Estimate and plug in', ua: 'Математика: оцінити й підставити',
    idea: 'Не завжди треба розв’язувати: можна підставити варіанти або оцінити.',
    steps: [
      { h: 'Estimate', t: 'Приблизно оціни відповідь і викресли неможливі варіанти.' },
      { h: 'Plug in answers', t: 'Підстав варіанти в умову, почни з середнього за величиною.' },
      { h: 'Units', t: 'Хвилини чи години, метри чи сантиметри? Переведи до розрахунку.' },
      { h: 'Percent of what?', t: '«На 10 % більше, ніж у Майка» — від Майка. А «Майк на скільки менше» — від іншої величини. Середнє: спершу суму (середнє × кількість), потім ділимо.' },
      { h: 'Long one? Later', t: 'Довга задача → позначка, на другий прохід.' },
    ],
  },
  {
    id: 'logic', exam: 'gap', types: ['gap_logic'], week: 7,
    title: 'Draw a table', ua: 'Логічні задачі: таблиця на чернетці',
    idea: 'Не тримай умови в голові: таблиця з ✓ і ✗ на чернетці.',
    steps: [
      { h: 'Grid', t: 'Рядки — люди/предмети, стовпці — властивості. Чернетка в застосунку є.' },
      { h: 'Surest fact first', t: 'Почни з умови, яка дає точну відповідь («Anna is second»).' },
      { h: '✓ and ✗', t: 'Кожна ✓ дає ✗ в усьому рядку і стовпці.' },
      { h: 'Read the question type', t: '«Certainly true», «could be true», «contradicts the conditions», «who can…» — це різні питання. Підкресли тип питання до того, як шукати відповідь.' },
      { h: 'Check options', t: 'Перевір кожен варіант за таблицею: що «must be true», а що лише «could be».' },
    ],
  },
]

export const secretById = (id: string) => SECRETS.find((s) => s.id === id)
export const secretsForType = (type: string) => SECRETS.filter((s) => s.types.includes(type))
