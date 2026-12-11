import type { McqItem } from '../lib/items'
import { COMPARE_OPTIONS, SUFFICIENCY_OPTIONS, type Chart, type Grid } from './gap2'

/**
 * SEALED GAP mock test 2 (week 8): 54 new items, real section order and format.
 * Never used in drills or in GAP mock 1. All items are original (ABROAD, SCIO format);
 * maths keys checked, the logic puzzle verified by exhaustive search (5 possible orders).
 */
type O = [string, string, string, string]
type A = 0 | 1 | 2 | 3
const n = (k: number) => String(k).padStart(2, '0')
const items: McqItem[] = []
const add = (type: string, stem: string, options: O, answer: number, explain: string, extra: Partial<McqItem> = {}) =>
  items.push({ id: `gm2-${n(items.length + 1)}`, type, week: 8, stem, options, answer: answer as A, explain, sealed: true, ...extra })

// 1–3 Sentence completion
const SC = 'Choose the option that best fits the meaning and style of the text (in the given order).\n'
add('gap_sentence_completion', SC + 'Despite the ______ weather, the outdoor concert attracted a ______ crowd.', ['miserable – record', 'perfect – record', 'miserable – tiny', 'sunny – small'], 0, '«Despite» — контраст: погана погода, але рекордний натовп.')
add('gap_sentence_completion', SC + 'The scientist’s claims were initially met with ______, but later studies ______ her results.', ['enthusiasm – rejected', 'scepticism – confirmed', 'scepticism – disproved', 'indifference – ignored'], 1, '«initially … but later» — зміна: спершу сумнів, потім підтвердження.')
add('gap_sentence_completion', SC + 'Because the bridge had been ______ for years, the council decided to ______ it rather than repair it once again, even though this would ______ the costs.', ['maintained – close – reduce', 'neglected – paint – lower', 'admired – demolish – cut', 'neglected – replace – increase'], 3, 'Міст роками занедбували → замінити замість чергового ремонту, хоч це й збільшить витрати («even though»).')

// 4–6 Analogies
const AN = 'Choose the pair of words that best fills the gaps (in the given order), so that the relationship on the right of “=” is most like the one on the left:\n'
add('gap_analogies', AN + 'CONDUCTOR : ______ = ______ : TEAM', ['music – sport', 'orchestra – coach', 'baton – player', 'concert – match'], 1, 'Той, хто керує : група. conductor : orchestra = coach : team.')
add('gap_analogies', AN + 'THERMOMETER : ______ = ______ : WEIGHT', ['heat – kilogram', 'doctor – shop', 'temperature – scales', 'mercury – heavy'], 2, 'Прилад : що він вимірює. thermometer : temperature = scales : weight.')
add('gap_analogies', AN + 'NOVEL : ______ = ______ : PAINTER', ['chapter – canvas', 'reader – gallery', 'book – artist', 'writer – picture'], 3, 'Твір : автор. novel : writer = picture : painter.')

// 7–9 Synonym + antonym
add('gap_syn_ant', 'The manager gave a **candid** account of the company’s problems.', ['brief', 'frank', 'gloomy', 'detailed'], 1, 'candid = відвертий (frank); протилежне — evasive (ухильний).', { pair: { options: ['cheerful', 'lengthy', 'evasive', 'modern'], answer: 2 } })
add('gap_syn_ant', 'The new film received **lukewarm** reviews.', ['hostile', 'excellent', 'numerous', 'unenthusiastic'], 3, 'lukewarm = прохолодний, без ентузіазму; протилежне — enthusiastic.', { pair: { options: ['few', 'enthusiastic', 'late', 'short'], answer: 1 } })
add('gap_syn_ant', 'Her success was the result of **meticulous** preparation.', ['careful', 'quick', 'secret', 'expensive'], 0, 'meticulous = ретельний (careful); протилежне — careless.', { pair: { options: ['careless', 'slow', 'public', 'cheap'], answer: 0 } })

// 10–14 Odd part of text
const OP = 'Which of the following parts of the text is NOT consistent with its overall meaning?'
const odd = (title: string, parts: string[], ans: number, ex: string) => add('gap_odd_part', OP, ['A', 'B', 'C', 'D'], ans, ex, { passage: { title, parts } })
odd('Bees', ['Bees pollinate a large share of the world’s food crops.', 'Their numbers have fallen in many regions in recent decades.', 'Because of this decline, farmers no longer depend on pollination at all.', 'Scientists blame pesticides, disease and the loss of natural habitats.'], 2, 'C суперечить A: фермери залежать від запилення.')
odd('Working from home', ['Remote work has made commuting unnecessary for every type of job.', 'Many office workers now spend part of the week working from home.', 'Employers report savings on the cost of office space.', 'Some employees, however, miss daily contact with their colleagues.'], 0, 'A суперечить B: лише частина тижня і лише офісна робота.')
odd('The Moon', ['The Moon is Earth’s only natural satellite.', 'It takes about 27 days to orbit Earth.', 'Its gravity is responsible for most of the tides in the oceans.', 'Because it has a thick atmosphere, its temperature hardly changes between day and night.'], 3, 'D хибне: у Місяця майже немає атмосфери, тому різниця температур величезна.')
odd('Paper or screen?', ['Some studies suggest that people remember texts better when they read them on paper.', 'Screens, on the other hand, have no effect at all on how people read.', 'One explanation is that paper gives readers a physical sense of where information is.', 'Others argue that the difference is small and is decreasing as people get used to screens.'], 1, 'B суперечить A і D: різниця є, хоч і невелика.')
odd('Glaciers', ['Glaciers store about 70% of the world’s fresh water.', 'As temperatures rise, many glaciers are shrinking.', 'This growth of glaciers is expected to continue throughout the century.', 'Melting glaciers contribute to rising sea levels.'], 2, 'C суперечить B: льодовики зменшуються, а не ростуть.')

// 15–20 Short texts
const st = (text: string, q: string, options: O, ans: number, ex: string) => add('gap_short_texts', q, options, ans, ex, { passage: { text } })
st('In a school, every pupil who plays in the orchestra also sings in the choir. Some members of the choir play football.', 'Which of the following statements must be true?', ['Anyone who does not sing in the choir does not play in the orchestra.', 'All choir members play in the orchestra.', 'Some football players play in the orchestra.', 'No football player sings in the choir.'], 0, 'Оркестр → хор. Отже, хто не в хорі, той не в оркестрі. Про футболістів в оркестрі нічого не відомо.')
st('Over the past ten years, the number of bicycles sold in the town has tripled, while the population has stayed the same.', 'Which of the following statements can be inferred from the text?', ['More residents cycle to work than drive.', 'Car sales have fallen.', 'Bicycle sales per resident have increased.', 'Bicycles have become cheaper.'], 2, 'Продажі ×3 за тієї ж кількості жителів → продажі на одного жителя зросли. Решта — не з тексту.')
st('A study found that students who ate breakfast scored higher in morning tests than students who skipped it. The researchers concluded that breakfast improves concentration.', 'Which of the following, if true, most weakens the researchers’ conclusion?', ['Breakfast in the school canteen costs less than a bus ticket.', 'The morning tests were more difficult than the tests in the afternoon.', 'Some of the students ate their breakfast at school rather than at home.', 'Students who eat breakfast also tend to sleep more, which is known to improve test scores.'], 3, 'Альтернативна причина: справа може бути у сні, а не в сніданку.')
st('All the flights that were delayed on Monday were operated by SkyJet. Flight 207 was not operated by SkyJet.', 'Which of the following statements must be true?', ['Flight 207 was not delayed on Monday.', 'Flight 207 was delayed on Tuesday.', 'All SkyJet flights were delayed on Monday.', 'Flight 207 did not fly on Monday.'], 0, 'Усі затримані в понеділок — SkyJet; 207 не SkyJet → він не був затриманим у понеділок. Чи літав — невідомо.')
st('The museum is open every day except Monday. On public holidays it is open even if they fall on a Monday, but it closes two hours earlier than usual.', 'Easter Monday is a public holiday. Which of the following statements is true?', ['The museum is closed on Easter Monday.', 'The museum closes earlier on Easter Monday than on a normal opening day.', 'The museum stays open longer on Easter Monday.', 'The museum opens two hours later on Easter Monday.'], 1, 'Свято → відкрито навіть у понеділок, але закривається на дві години раніше.')
st('Since the city introduced a fee for driving into the centre, traffic there has fallen by 20%, while the number of bus passengers has risen by 15%.', 'Which of the following statements is best supported by the text?', ['Bus tickets have become cheaper.', 'Air pollution in the centre has fallen by exactly 20%.', 'Some former drivers have probably switched to other ways of travelling.', 'The fee is too high.'], 2, 'Менше машин і більше пасажирів автобусів → імовірно, частина водіїв пересіла. Решта не випливає.')

// 21–26 Long text
const NAPS = { title: 'The power of naps', text:
`Napping is often seen as a sign of laziness, especially in countries where the working day is long. Yet a growing body of research suggests that a short sleep during the day can improve memory, mood and alertness. In one well-known study, NASA found that pilots who took a 26-minute nap during long flights were 34% more alert afterwards than pilots who stayed awake.
The length of the nap matters. A nap of 10 to 20 minutes allows the brain to rest without entering deep sleep, so the napper wakes up feeling refreshed. Longer naps, of around an hour, include deep sleep and can help with remembering facts, but they often leave people feeling groggy for a while — a state known as “sleep inertia”. A full cycle of about 90 minutes avoids this problem, because the sleeper wakes up after the deep stage has ended, but few people have that much time during the day.
Timing is also important. Most people feel a natural dip in energy in the early afternoon, between about 1 and 3 p.m. Napping during this period is easiest, while naps late in the afternoon can make it harder to fall asleep at night.
Not everyone benefits equally. People who suffer from insomnia are usually advised to avoid daytime naps altogether, since these can reduce the “sleep pressure” that helps them fall asleep in the evening. Some studies have also linked frequent long naps in older adults to health problems, although it is not clear whether the naps cause these problems or are simply a sign of them.
Despite this, a number of companies have started providing quiet rooms where employees can nap. Their managers argue that a rested worker is a productive one — and that twenty minutes of sleep costs less than an afternoon of mistakes.` }
const lt = (q: string, options: O, ans: number, ex: string) => add('gap_long_text', q, options, ans, ex, { passage: NAPS, set: 'gm2-long' })
lt('What did the NASA study show?', ['Pilots who napped made fewer mistakes when landing.', 'Pilots should not sleep during flights.', 'Pilots who napped were more alert than those who did not.', 'Long naps are better than short ones.'], 2, '«34% more alert afterwards than pilots who stayed awake». Про помилки при посадці не сказано.')
lt('Why do naps of around an hour often leave people groggy?', ['They include deep sleep.', 'They are taken too late in the day.', 'They are too short to be refreshing.', 'They reduce sleep pressure.'], 0, 'Годинний сон містить глибоку фазу → «sleep inertia».')
lt('According to the text, what is the advantage of a 90-minute nap?', ['It improves memory more than any other nap.', 'It can be taken at any time of day.', 'It is the easiest nap to fit into a working day.', 'The sleeper wakes up after deep sleep has ended.'], 3, '«the sleeper wakes up after the deep stage has ended». Навпаки, часу на нього мало.')
lt('Which two of the following statements are true according to the text?\nI. Naps of 10–20 minutes do not usually include deep sleep.\nII. The best time for a nap is late in the afternoon.\nIII. People with insomnia are often advised not to nap.\nIV. Frequent long naps have been proven to cause health problems in older adults.', ['I and II', 'I and III', 'II and IV', 'III and IV'], 1, 'I і III. II — навпаки (ранній полудень). IV — зв’язок є, але причинність не доведена.')
lt('Which two of the following statements can be inferred from the text?\nI. A 20-minute nap is unlikely to cause sleep inertia.\nII. A nap at 5 p.m. may make it harder to sleep at night.\nIII. All companies now provide rooms for napping.\nIV. Insomnia is caused by daytime naps.', ['I and II', 'I and III', 'II and IV', 'III and IV'], 0, 'I (короткий сон без глибокої фази) і II (пізні дрімоти заважають сну). III — «a number of companies», не всі; IV — не стверджується.')
lt('Which of the following best describes the managers’ argument in the last paragraph?', ['Naps are a reward for hard work.', 'Allowing short naps may save the company money.', 'Employees should nap instead of taking a lunch break.', 'Naps are more important than training.'], 1, '«twenty minutes of sleep costs less than an afternoon of mistakes» → вигідно компанії.')

// 27–32 Graphs & tables
const LANG: Chart = { kind: 'line', title: 'Share of students choosing each foreign language', unit: '%', labels: ['2021', '2022', '2023', '2024'], series: [{ name: 'English', values: [52, 55, 58, 60] }, { name: 'German', values: [30, 26, 24, 20] }] }
const CINEMA: Chart = { kind: 'table', title: 'Cinema tickets sold', unit: 'thousands', labels: ['Mon', 'Tue', 'Wed', 'Thu'], series: [{ name: 'Adults', values: [12, 15, 9, 14] }, { name: 'Children', values: [6, 5, 9, 8] }] }
const gr = (chart: Chart, set: string, q: string, options: O, ans: number, ex: string) => add('gap_graphs', q, options, ans, ex, { chart, set })
gr(LANG, 'gm2-gr1', 'In which year was the difference between the shares of English and German the largest?', ['2021', '2022', '2023', '2024'], 3, 'Різниця: 22 / 29 / 34 / 40 → 2024.')
gr(LANG, 'gm2-gr1', 'By how many percentage points did the share of students choosing German fall from 2021 to 2024?', ['6', '8', '10', '12'], 2, '30 − 20 = 10 п. п.')
gr(LANG, 'gm2-gr1', 'In 2023, a school had 450 students. If the same percentages applied there, how many of them chose German?', ['96', '108', '112', '124'], 1, '24 % від 450 = 0.24 · 450 = 108.')
gr(CINEMA, 'gm2-gr2', 'On which day did children account for exactly half of the tickets sold?', ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], 2, 'Середа: 9 дітей із 18.')
gr(CINEMA, 'gm2-gr2', 'How many children’s tickets were sold in total over the four days?', ['26,000', '28,000', '30,000', '32,000'], 1, '6 + 5 + 9 + 8 = 28 тис.')
gr(CINEMA, 'gm2-gr2', 'By approximately what percentage was the total number of tickets on Thursday higher than on Monday?', ['18 %', '20 %', '22 %', '25 %'], 2, 'Чт 22, Пн 18 → 4/18 ≈ 22 %.')

// 33–38 Comparing values
const cv = (cond: string, l: string, r: string, ans: number, ex: string) => add('gap_compare', `${cond ? `${cond}\n` : 'Compare the two values.\n'}Left: ${l}\nRight: ${r}`, COMPARE_OPTIONS, ans, ex)
cv('', '7/9', '0.78', 1, '7/9 = 0.777… < 0.78.')
cv('A shirt costs 800 CZK. Its price is raised by 25% and then reduced by 20%.', 'the final price', '800 CZK', 2, '800 · 1.25 = 1 000; 1 000 · 0.8 = 800.')
cv('x < 0', 'x²', 'x', 0, 'x² > 0 > x.')
cv('a + b = 10 and a > b', 'a', '5', 0, 'Якщо a > b і сума 10, то a > 5.')
cv('A rectangle has a perimeter of 20 cm.', 'its area', '25 cm²', 3, 'Площа ≤ 25 (25 — якщо це квадрат, а квадрат теж прямокутник) → може бути менше або дорівнювати.')
cv('', '3⁵', '2⁸', 1, '3⁵ = 243 < 2⁸ = 256.')

// 39–40 Enough information?
const su = (q: string, s1: string, s2: string, ans: number, ex: string) => add('gap_sufficiency', `Is the information sufficient to answer the question?\n${q}\n(1) ${s1}\n(2) ${s2}`, SUFFICIENCY_OPTIONS, ans, ex)
su('What is the value of x + y?', 'x − y = 4', '2x + 2y = 18', 1, '(2): x + y = 9. (1) нічого не каже про суму.')
su('How many books does Petra have?', 'If Petra gave away 5 books, she would have three times as many books as Eva.', 'Eva has 10 books.', 2, 'Разом: P − 5 = 3 · 10 → P = 35. Окремо — ні.')

// 41–45 Maths (no calculator)
add('gap_maths', 'A train travels 180 km in 2 hours and 15 minutes. What is its average speed?', ['75 km/h', '80 km/h', '85 km/h', '90 km/h'], 1, '180 / 2.25 = 80 km/h.')
add('gap_maths', 'What is 15% of 240 minus 20% of 150?', ['6', '9', '12', '3'], 0, '36 − 30 = 6.')
add('gap_maths', 'The average of four numbers is 12. Three of them are 8, 10 and 15. What is the fourth number?', ['12', '14', '15', '17'], 2, '4 · 12 = 48; 48 − 33 = 15.')
add('gap_maths', 'A right-angled triangle has legs of 6 cm and 8 cm. What is its perimeter?', ['18 cm', '20 cm', '22 cm', '24 cm'], 3, 'Гіпотенуза √(36 + 64) = 10 → 6 + 8 + 10 = 24.')
add('gap_maths', 'If 3x − 7 = 2x + 5, what is x²?', ['100', '121', '144', '169'], 2, 'x = 12 → x² = 144.')

// 46–48 Mathematising
add('gap_word_problems', 'A taxi charges a fixed fee of 60 CZK plus 25 CZK per kilometre. Which formula gives the price P (in CZK) of a journey of k kilometres?', ['P = 85k', 'P = 60k + 25', 'P = 25k + 60', 'P = 60 + k/25'], 2, 'Фіксовано 60 + 25 за кожен км → P = 25k + 60.')
add('gap_word_problems', 'Which expression should replace the question mark so that the equality holds for every x?\n(x + 4)² = x² + ? + 16', ['4x', '8x', '16x', 'x'], 1, '(a + b)² = a² + 2ab + b² → 2 · 4 · x = 8x.')
add('gap_word_problems', 'Anna is three times as old as her son. In 12 years, she will be twice as old as him. How old is her son now?', ['8', '10', '12', '14'], 2, 'A = 3s; 3s + 12 = 2(s + 12) → s = 12.')

// 49–54 Logic (verified by exhaustive search: 5 possible orders)
const DELIVERY = { title: 'Five parcels', text:
`Five parcels — P, Q, R, S and T — are delivered on five working days, one parcel each day, from Monday to Friday.
• Q is delivered on the day immediately after R.
• S is delivered neither on Monday nor on Friday.
• T is delivered on an earlier day than P.
• P is not delivered on Wednesday.` }
const DELIVERY_GRID: Grid = { rows: ['P', 'Q', 'R', 'S', 'T'], cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
const lg = (q: string, options: O, ans: number, ex: string) => add('gap_logic', q, options, ans, ex, { passage: DELIVERY, grid: DELIVERY_GRID, set: 'gm2-parcels' })
lg('Which of the following must be true?', ['T is delivered on Monday.', 'S is delivered on Wednesday.', 'Q is not delivered on Monday.', 'R is delivered on an earlier day than P.'], 2, 'Q завжди після R, тож не може бути в понеділок. Інші твердження в деяких варіантах хибні.')
lg('If S is delivered on Tuesday, which parcel is delivered on Wednesday?', ['R', 'T', 'P', 'Q'], 0, 'S у вівторок → T у понеділок (T перед P), R–Q — середа–четвер, P — п’ятниця.')
lg('Which parcel can NOT be delivered on Thursday?', ['Q', 'P', 'R', 'S'], 1, 'P або у вівторок, або в п’ятницю — у четвер ніколи.')
lg('How many different delivery orders satisfy all the conditions?', ['4', '5', '6', '7'], 1, 'TPSRQ, RQSTP, RQTSP, TRQSP, TSRQP — п’ять.')
lg('If P is delivered on Tuesday, which of the following must be true?', ['R is delivered on Wednesday.', 'S is delivered on Thursday.', 'T is delivered on Wednesday.', 'Q is delivered on Friday.'], 3, 'P у вівторок → T у понеділок; S не в п’ятницю → S у середу; R–Q — четвер–п’ятниця.')
lg('If R is delivered on Monday, on which days could T be delivered?', ['only on Wednesday', 'only on Thursday', 'on Wednesday or Thursday', 'on Tuesday or Wednesday'], 2, 'R пн, Q вт; P у п’ятницю (не в середу, після T); S і T — середа й четвер у будь-якому порядку.')

export const SEALED_GAP_MOCK_2: McqItem[] = items
