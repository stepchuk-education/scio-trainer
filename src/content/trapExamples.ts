/* One example per trap, written like a real SCIO question (in English, four options).
   a = the right option, t = the trap option. `text` is the bit of the text or recording the question is about.
   `why` is short and in the student's own words: what she would think, and why it is wrong. All examples are original. */

export interface TrapExample { text?: string; q: string; o: [string, string, string, string]; a: number; t: number; why: string }

export const TRAP_EXAMPLES: Record<string, TrapExample> = {
  // ── Reading & Listening
  'rl:nm': {
    text: 'Our café opens at 8 a.m. and serves breakfast until 11.',
    q: 'Which of the following is stated in the text?',
    o: ['The café serves breakfast until 11.', 'The café is popular with students.', 'The café closes at 11.', 'Breakfast is free on Sundays.'], a: 0, t: 1,
    why: '«Кафе популярне серед студентів» — звучить правдоподібно. Але покажи це речення в тексті — його немає.',
  },
  'rl:op': {
    text: 'Tom rarely misses a training session, even in winter.',
    q: 'What do we learn about Tom?',
    o: ['He often misses training.', 'He trains regularly.', 'He only trains in winter.', 'He has stopped training.'], a: 1, t: 0,
    why: 'rarely misses = майже ніколи не пропускає. Варіант A каже навпаки — «часто пропускає».',
  },
  'rl:wd': {
    text: 'The bridge was built in just two years and opened in 1998.',
    q: 'Which statement is true according to the text?',
    o: ['The bridge took ten years to build.', 'The bridge opened in 1998.', 'The bridge was built in 1988.', 'The bridge was closed in 1998.'], a: 1, t: 0,
    why: 'Тема та сама — будівництво мосту. Але в тексті два роки, а не десять: одна деталь інша — і варіант хибний.',
  },
  'rl:ex': {
    text: 'Most of the participants said that the course was useful.',
    q: 'What does the text say about the course?',
    o: ['All the participants liked it.', 'Most participants found it useful.', 'Nobody finished it.', 'It was too long.'], a: 1, t: 0,
    why: 'most — «більшість», а не all — «усі». Сильне слово у варіанті — сигнал перевірити, чи текст каже так само сильно.',
  },
  'rl:ht': {
    text: 'Entry to the museum is free, but special exhibitions require a ticket.',
    q: 'Which statement is true according to the text?',
    o: ['Entry to the museum, including all exhibitions, is free.', 'Visitors pay only for special exhibitions.', 'The museum is closed to the public.', 'Tickets are sold online only.'], a: 1, t: 0,
    why: 'Перша половина правда (вхід безкоштовний), друга — ні (виставки платні). Варіант правильний, лише якщо правдива кожна його частина.',
  },
  'rl:ec': {
    text: '🎧 “I thought I’d missed the train, but luckily it was ten minutes late.”',
    q: 'What happened to the speaker?',
    o: ['She missed the train.', 'She caught the train because it was late.', 'She arrived ten minutes early.', 'She decided to take a bus.'], a: 1, t: 0,
    why: 'Слово missed прозвучало, тому A «чується» правильним. Але вона потяг не пропустила — він запізнився.',
  },
  'rl:na': {
    text: '“Dear Mr Novak, I’m afraid I can’t come to Friday’s meeting because I’ll be away. Could you let me know what is decided about the new office? Best wishes, Sarah”',
    q: 'Why is Sarah writing the email?',
    o: ['To ask about the new office.', 'To say that she will miss the meeting.', 'To invite Mr Novak to a meeting.', 'To complain about the office.'], a: 1, t: 0,
    why: 'Про офіс Сара справді питає — але між іншим, наприкінці. Пише вона, бо не прийде на зустріч. Питання «навіщо пише», а не «про що ще згадує».',
  },
  'rl:ce': {
    text: 'After the city introduced stricter rules on selling alcohol, an illegal market began to grow.',
    q: 'Which statement is true according to the text?',
    o: ['Stricter rules were introduced because of the illegal market.', 'The illegal market grew after the rules became stricter.', 'The rules stopped the illegal market.', 'Alcohol is no longer sold in the city.'], a: 1, t: 0,
    why: 'У тексті: спершу правила → потім ринок. У варіанті A стрілку перевернули: ніби ринок спричинив правила.',
  },
  'rl:ws': {
    text: 'Critics say the new stadium is far too expensive. The mayor, however, believes it will pay for itself within ten years.',
    q: 'What is the mayor’s opinion?',
    o: ['The stadium is far too expensive.', 'The stadium will eventually pay for itself.', 'The stadium should not be built.', 'The critics are right.'], a: 1, t: 0,
    why: '«Занадто дорогий» — це думка критиків, не мера. Знайди в тексті ім’я і читай лише слова цієї людини.',
  },

  // ── Use of English
  'uoe:lk': {
    q: 'The new law aims to ___ air pollution in the city centre.',
    o: ['cure', 'curb', 'curse', 'curve'], a: 1, t: 0,
    why: 'cure схоже на curb і ніби «лікує» проблему. Але cure — лікувати хворобу. Забруднення стримують: curb pollution.',
  },
  'uoe:co': {
    q: 'The young athlete is set to ___ history at the Olympics.',
    o: ['do', 'make', 'take', 'write'], a: 1, t: 0,
    why: 'do і make обидва «робити». Але з history кажуть лише make history — це стала пара.',
  },
  'uoe:pr': {
    q: 'There has been a sharp rise ___ the price of food.',
    o: ['of', 'in', 'on', 'at'], a: 1, t: 0,
    why: '«Зростання чого» → хочеться of. Але зростання ціни — a rise in prices. Прийменник вчимо разом зі словом.',
  },
  'uoe:cf': {
    q: '___ it was raining heavily, the match went ahead.',
    o: ['Despite', 'Although', 'Because', 'Unless'], a: 1, t: 0,
    why: 'Despite і although обидва «незважаючи на». Але після пропуску ціле речення (it was raining) — це although. Після despite — іменник: despite the rain.',
  },
  'uoe:vp': {
    q: 'Many people are opposed to ___ meat.',
    o: ['eat', 'to eat', 'eating', 'have eaten'], a: 2, t: 1,
    why: 'to eat виглядає звично. Але to тут — частина opposed to, тобто прийменник. Після прийменника — -ing: opposed to eating.',
  },
  'uoe:ap': {
    q: 'In those days, letters ___ by hand.',
    o: ['wrote', 'were written', 'had written', 'are writing'], a: 1, t: 0,
    why: 'Час правильний (минулий), але листи самі не пишуть — їх писали люди. Потрібен пасив: were written.',
  },
  'uoe:tm': {
    q: 'By the time she is thirty, she ___ her own company.',
    o: ['will start', 'will have started', 'starts', 'started'], a: 1, t: 0,
    why: 'By the time = «до того моменту» — дія вже буде завершена. Тому will have started, а не просто will start.',
  },
  'uoe:nr': {
    q: 'They live in a ___ village, two hours from the nearest town.',
    o: ['foreign', 'remote', 'single', 'wide'], a: 1, t: 0,
    why: 'Обидва ніби «далекий». Але foreign — іноземний, а remote — віддалений від усього. Підстав і перевір значення.',
  },
  'uoe:hp': {
    q: 'The report laid ___ the problems in the school system.',
    o: ['bear', 'bare', 'bore', 'beer'], a: 1, t: 0,
    why: 'bear і bare звучать однаково. Але lay bare = розкрити, оголити. bear — нести, терпіти (або ведмідь).',
  },
  'uoe:gf': {
    q: 'This is the man ___ car was stolen last night.',
    o: ['who', 'whose', 'which', 'whom'], a: 1, t: 0,
    why: 'Про людину — тож хочеться who. Але тут питання «чия машина?» — whose.',
  },

  // ── GAP · Verbal
  'gapv:wl': {
    text: 'BAKER : BREAD',
    q: 'Choose the pair whose relationship is most similar to the relationship between the words in capitals.',
    o: ['tailor : thread', 'tailor : suit', 'baker : oven', 'bread : flour'], a: 1, t: 0,
    why: 'Склади речення: «пекар робить хліб». Нитка — те, з чого кравець шиє, а не те, що він робить. Кравець робить костюм.',
  },
  'gapv:of': {
    text: 'HEAVY : CARRY',
    q: 'Choose the pair whose relationship is most similar to the relationship between the words in capitals.',
    o: ['understand : complicated', 'complicated : understand', 'light : lift', 'carry : load'], a: 1, t: 0,
    why: '«Важке — важко нести» → «складне — важко зрозуміти». Слова в A ті самі, але порядок перевернутий.',
  },
  'gapv:lo': {
    text: '(A) The town wants fewer tourists, (B) but those who come should stay longer and spend more. (C) The town council therefore plans to attract as many visitors as possible. (D) Locals are tired of crowded streets and noisy bars.',
    q: 'Which part of the text does not fit?',
    o: ['(A)', '(B)', '(C)', '(D)'], a: 2, t: 3,
    why: 'D найемоційніше, тож «кидається в очі». Але воно підтримує думку тексту. Зайве — тихе C: «якомога більше туристів» суперечить «менше туристів».',
  },
  'gapv:ec': {
    text: 'He expressed justified concern about the plan.',
    q: 'Choose the synonym and the antonym of the word “justified”.',
    o: ['angry – calm', 'valid – unreasonable', 'fair – honest', 'proven – famous'], a: 1, t: 0,
    why: 'angry / calm — про настрій речення, а не про слово justified. Підстав: «valid concern» — сенс той самий.',
  },
  'gapv:ht': {
    text: 'The route is ___ for beginners, but its length makes it ___ for young children.',
    q: 'Choose the option that best fits the gaps.',
    o: ['easy – effortless', 'suitable – exhausting', 'dangerous – ideal', 'short – pleasant'], a: 1, t: 0,
    why: 'easy у першому пропуску підходить. Але after but має бути протилежне — effortless не підходить. Перевіряй кожне слово пари.',
  },

  // ── GAP · Analytical
  'gapa:pd': {
    text: 'Quantity A: half the sum of the angles of a square.   Quantity B: the sum of the angles of a triangle.',
    q: 'Compare the two quantities.',
    o: ['A is greater', 'B is greater', 'A and B are equal', 'It cannot be determined'], a: 2, t: 3,
    why: 'Хочеться D, бо «геометрія — щось невідоме». Але обидва числа відомі: 360 : 2 = 180 і 180. Можна порахувати — рахуй.',
  },
  'gapa:ha': {
    text: 'A jacket and a skirt together cost more than a T-shirt and the same jacket.   Quantity A: the price of the T-shirt.   Quantity B: the price of the jacket.',
    q: 'Compare the two quantities.',
    o: ['A is greater', 'B is greater', 'A and B are equal', 'It cannot be determined'], a: 3, t: 1,
    why: 'Піджак «звичайно» дорожчий за футболку — але це ми додумали. З умови: спідниця > футболка. Про піджак нічого не відомо.',
  },
  'gapa:sd': {
    text: 'What is the sum of five numbers?   (1) Their average is 27.   (2) The largest of them is 40.',
    q: 'Decide whether the information given is sufficient.',
    o: ['Statement (1) alone is sufficient', 'Statement (2) alone is sufficient', 'Both statements together are needed', 'The statements are not sufficient'], a: 0, t: 2,
    why: 'Хочеться «обидві разом» — так безпечніше. Але сума = середнє × кількість: 27 × 5. Вистачає першої. Не рахуй відповідь — спитай, чи даних досить.',
  },
  'gapa:ln': {
    text: 'Table: Test 3 — expected score 70, actual score 58.',
    q: 'What was the actual score in Test 3?',
    o: ['70', '58', '12', '64'], a: 1, t: 0,
    why: '70 стоїть першим, і око хапає його. Але це очікуваний бал. Спершу прочитай, що в якому рядку.',
  },
  'gapa:pa': {
    text: 'Shop A: sales grew from 100 to 120.   Shop B: sales grew from 10 to 15.',
    q: 'Which shop’s sales grew more in percentage terms?',
    o: ['Shop A', 'Shop B', 'Both grew equally', 'It cannot be determined'], a: 1, t: 0,
    why: 'У штуках A виросла більше (+20 проти +5). Але питають про відсотки: A +20 %, B +50 %.',
  },
  'gapa:pb': {
    text: 'Patrik runs 10 % faster than Mike. In the same time, Patrik covers 4,400 m.',
    q: 'How far does Mike run in that time?',
    o: ['3,960 m', '4,000 m', '4,840 m', '4,040 m'], a: 1, t: 0,
    why: 'Хочеться відняти 10 % від 4 400. Але 10 % рахують від Майка: Патрік = Майк × 1,1 → 4 400 : 1,1 = 4 000.',
  },
  'gapa:av': {
    text: 'The average score of 20 pupils is 200.',
    q: 'What must a 21st pupil score for the average to become 210?',
    o: ['210', '410', '400', '220'], a: 1, t: 0,
    why: '«Щоб середнє стало 210, треба 210» — так здається. Рахуємо через суму: 21 × 210 − 20 × 200 = 410.',
  },
  'gapa:bd': {
    text: 'Pupils with at least 25 points pass. Eva has 25 points.',
    q: 'Which statement is true?',
    o: ['Eva did not pass.', 'Eva passed.', 'Eva needed one more point.', 'It cannot be determined.'], a: 1, t: 0,
    why: '«Не менше 25» — і 25 теж підходить. Межа входить.',
  },
  'gapa:wq': {
    text: 'Jan, Petr, Eva and Vera each have a different pet: a dog, a cat, a parrot or a fish. Jan has neither a dog nor a parrot. Eva has the cat.',
    q: 'Who could have the parrot?',
    o: ['Only Vera', 'Petr or Vera', 'Jan or Petr', 'Only Petr'], a: 1, t: 0,
    why: 'Шукаємо одну людину — і зупиняємось на Вірі. Але питають «хто може», а не «в кого точно». Може і Петр, і Віра.',
  },
  'gapa:cs': {
    text: 'A ticket costs €12. A group of 5 people gets a 15 % discount on the total price.',
    q: 'How much does the group pay?',
    o: ['€45', '€51', '€58.20', '€60'], a: 1, t: 0,
    why: 'Поспіхом відняли 15 € замість 15 %. Разом 60 €, знижка 15 % — це 9 €: 60 − 9 = 51 €.',
  },
}
