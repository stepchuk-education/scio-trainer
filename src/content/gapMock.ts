import type { McqItem } from '../lib/items'
import { COMPARE_OPTIONS, SUFFICIENCY_OPTIONS, type Chart, type Grid } from './gap2'

/**
 * SEALED GAP mock test (54 items, real section order and format).
 * These items never appear in drills — so the in-app GAP mock is a genuinely new test.
 * All items are original; maths and logic keys verified (logic by exhaustive search).
 */
type O = [string, string, string, string]
type A = 0 | 1 | 2 | 3
const n = (k: number) => String(k).padStart(2, '0')
const items: McqItem[] = []
const add = (type: string, stem: string, options: O, answer: number, explain: string, extra: Partial<McqItem> = {}) =>
  items.push({ id: `gm1-${n(items.length + 1)}`, type, week: 7, stem, options, answer: answer as A, explain, sealed: true, ...extra })

// 1–3 Sentence completion
const SC = 'Choose the option that best fits the meaning and style of the text (in the given order).\n'
add('gap_sentence_completion', SC + 'Although the museum’s new wing was ______ by critics, visitor numbers have ______ since it opened.', ['praised – risen', 'criticised – risen', 'criticised – fallen', 'ignored – stayed the same'], 1, '«Although» — контраст: критикували, але відвідуваність зросла.')
add('gap_sentence_completion', SC + 'Because the instructions were so ______, many participants ______ the task and had to start again.', ['vague – misunderstood', 'clear – completed', 'detailed – enjoyed', 'short – finished'], 0, 'Нечіткі інструкції → неправильно зрозуміли й почали знову.')
add('gap_sentence_completion', SC + 'The company’s decision to ______ the factory was ______ by rising costs, but it also ______ hundreds of local jobs.', ['expand – prevented – created', 'sell – stopped – saved', 'close – driven – cost', 'rename – caused – added'], 2, 'Закрити через зростання витрат, але це коштувало сотень робочих місць.')

// 4–6 Analogies (two gaps)
const AN = 'Choose the pair of words that best fills the gaps (in the given order), so that the relationship on the right of “=” is most like the one on the left:\n'
add('gap_analogies', AN + '______ : FEATHER = ______ : SCALES', ['pillow – snake', 'bird – fish', 'wing – fin', 'nest – water'], 1, 'Тварина : її покрив. bird : feather = fish : scales.')
add('gap_analogies', AN + 'GENEROUS : ______ = ______ : COWARDICE', ['mean – fear', 'gift – coward', 'generosity – cowardly', 'kindness – brave'], 2, 'Прикметник : іменник від нього. generous : generosity = cowardly : cowardice.')
add('gap_analogies', AN + 'BLUEPRINT : ______ = ______ : FILM', ['architect – actor', 'paper – cinema', 'house – camera', 'building – script'], 3, 'План : те, що за ним створюють. blueprint : building = script : film.')

// 7–9 Synonym + antonym
const SA = (s: string) => s
add('gap_syn_ant', SA('The negotiations were **protracted**, lasting almost two years.'), ['lengthy', 'tense', 'secret', 'failed'], 0, 'protracted = затяжний (lengthy); протилежне — brief.', { pair: { options: ['calm', 'brief', 'open', 'successful'], answer: 1 } })
add('gap_syn_ant', SA('Her explanation was **lucid** and easy to follow.'), ['long', 'polite', 'clear', 'funny'], 2, 'lucid = ясний (clear); протилежне — confusing.', { pair: { options: ['short', 'rude', 'serious', 'confusing'], answer: 3 } })
add('gap_syn_ant', SA('The government’s response to the crisis was criticised as **sluggish**.'), ['harsh', 'slow', 'costly', 'weak'], 1, 'sluggish = повільний (slow); протилежне — swift.', { pair: { options: ['swift', 'gentle', 'cheap', 'strong'], answer: 0 } })

// 10–14 Odd part of text
const OP = 'Which of the following parts of the text is NOT consistent with its overall meaning?'
const odd = (title: string, parts: string[], ans: number, ex: string) => add('gap_odd_part', OP, ['A', 'B', 'C', 'D'], ans, ex, { passage: { title, parts } })
odd('Electric scooters', ['Electric scooters have become common in many European cities.', 'Their supporters say they reduce car traffic and pollution over short distances.', 'Critics, however, point to accidents and to scooters left blocking pavements.', 'For this reason, every European city has banned them completely.'], 3, 'D суперечить A (самокати поширені в багатьох містах).')
odd('Sharks', ['Sharks have existed for more than 400 million years.', 'Because they appeared only recently in evolutionary terms, they are poorly adapted to the ocean.', 'Today, more than 500 species of shark are known.', 'Many of them are threatened by overfishing.'], 1, 'B суперечить A: 400 млн років — дуже давно, не «нещодавно».')
odd('Night shifts', ['Working night shifts can disturb the body’s internal clock.', 'Studies link long-term night work to sleep problems and higher stress.', 'Nevertheless, night workers usually sleep better than day workers.', 'Experts recommend keeping a regular sleep schedule even on days off.'], 2, 'C суперечить B (проблеми зі сном).')
odd('City parks', ['Parks are of little value to city residents, who rarely use them.', 'Surveys show that most residents visit a park at least once a week.', 'Visitors say that parks help them to relax and to exercise.', 'Parks also help to cool cities during heatwaves.'], 0, 'A суперечить B і C.')
odd('Volcanic soil', ['Volcanic eruptions can destroy towns and farmland.', 'In the long term, however, volcanic ash makes soil very fertile.', 'This is why farming near volcanoes remains impossible for centuries afterwards.', 'Many of the world’s most productive vineyards grow on volcanic slopes.'], 2, 'C суперечить B і D (родючий ґрунт, виноградники).')

// 15–20 Short texts
const st = (text: string, q: string, options: O, ans: number, ex: string) => add('gap_short_texts', q, options, ans, ex, { passage: { text } })
st('In 2023, the city library extended its opening hours to 10 p.m. on weekdays. Since then, the number of visitors in the evening has doubled, while the number of daytime visitors has stayed the same.', 'Which of the following statements can be inferred from the text?', ['The total number of visitors has increased.', 'Most visitors now come in the evening.', 'The library is now open at weekends.', 'Daytime visitors now prefer to come in the evening.'], 0, 'Вечірніх удвічі більше, денних стільки ж → загальна кількість зросла.')
st('All the students who passed the entrance exam were invited to an interview. Martin was not invited to an interview.', 'Which of the following statements must be true?', ['Martin did not take the exam.', 'Martin did not pass the exam.', 'Martin failed the interview.', 'Some students who passed were not invited.'], 1, 'Усі, хто склав, запрошені; Мартина не запросили → він не склав. (Чи писав — невідомо.)')
st('Coral reefs cover less than 1% of the ocean floor, yet about a quarter of all marine species depend on them at some point in their lives.', 'Which of the following statements can be inferred from the text?', ['Most marine species live only on reefs.', 'Coral reefs are growing.', 'Coral reefs are important for marine biodiversity.', 'Only 1% of marine species live on reefs.'], 2, 'Чверть видів залежить від рифів → рифи важливі для біорізноманіття.')
st('A survey of 500 commuters found that those who cycled to work reported being happier than those who drove. The researchers concluded that cycling makes people happier.', 'Which of the following, if true, most weakens the researchers’ conclusion?', ['Cycling to work costs much less than driving and parking in the city.', 'Most of the commuters in the survey drove to work rather than cycled.', 'Some of the drivers in the survey also cycle in their free time at weekends.', 'People who are already happier and healthier are more likely to choose to cycle.'], 3, 'Альтернативне пояснення: щасливіші люди частіше обирають велосипед (зворотний зв’язок).')
st('No reptiles are warm-blooded. Some of the animals in the zoo’s new pavilion are reptiles.', 'Which of the following statements must be true?', ['Some animals in the pavilion are not warm-blooded.', 'All animals in the pavilion are reptiles.', 'No animal in the pavilion is warm-blooded.', 'Some warm-blooded animals are reptiles.'], 0, 'Ті тварини, що є рептиліями, не теплокровні.')
st('The price of a train ticket depends only on the distance travelled. A ticket from Brno to Prague costs more than a ticket from Brno to Olomouc.', 'Which of the following statements follows from the text?', ['Olomouc lies between Brno and Prague.', 'Prague is farther from Brno by train than Olomouc is.', 'Trains to Prague are faster.', 'Tickets to Olomouc are discounted.'], 1, 'Ціна залежить лише від відстані → до Праги далі.')

// 21–26 Long text
const YAWN = { title: 'Why do we yawn?', text:
`Almost all vertebrates yawn, from fish to birds to humans, and yet scientists still disagree about why. For a long time, the most popular explanation was that yawning increases the amount of oxygen in the blood. However, experiments in the 1980s showed that people who breathed air with extra oxygen yawned just as often as those who breathed normal air, and the theory has since been largely abandoned.
A more recent hypothesis suggests that yawning helps to cool the brain. When we yawn, we take in a large amount of air and stretch the jaw, which increases blood flow to the head. In one study, participants who held a cold pack against their forehead yawned far less often than those who held a warm pack. Supporters of this idea also point out that people yawn more in moderate temperatures than when it is very hot or very cold: in extreme heat, the air is too warm to cool anything, and in the cold there is little need for cooling.
Yawning is also famously contagious. Seeing, hearing or even reading about yawning can make us yawn. Interestingly, contagious yawning seems to be linked to social bonds: people are more likely to yawn after a family member or friend than after a stranger. Children under the age of about four rarely catch yawns, which some researchers connect to the fact that the ability to understand other people’s feelings develops gradually.
Despite these findings, no single theory explains every type of yawn. Babies yawn even before they are born, which suggests that yawning may have different functions at different stages of life. As one researcher put it, yawning may be one of the most common behaviours we know of — and one of the least understood.` }
const lt = (q: string, options: O, ans: number, ex: string) => add('gap_long_text', q, options, ans, ex, { passage: YAWN, set: 'gm1-long' })
lt('What happened to the theory that yawning increases oxygen in the blood?', ['It was confirmed by experiments in the 1980s.', 'It was largely abandoned after experiments showed no effect of extra oxygen.', 'It was combined with the brain-cooling hypothesis.', 'It is still the most widely accepted explanation.'], 1, 'Додатковий кисень не змінив частоту позіхань → теорію відкинули.')
lt('According to the brain-cooling hypothesis, why do people yawn less when it is very hot?', ['The body produces less heat.', 'People are more tired in the heat.', 'The warm air cannot cool the brain.', 'The jaw muscles relax in warm weather.'], 2, '«in extreme heat, the air is too warm to cool anything».')
lt('What did the study with cold and warm packs show?', ['Participants with a cold pack yawned less often.', 'Participants with a warm pack yawned less often.', 'The packs had no effect on yawning.', 'Cold packs made participants sleepy.'], 0, 'З холодним компресом позіхали значно рідше.')
lt('Which two of the following statements are true according to the text?\nI. Contagious yawning is more common between people who know each other.\nII. Children under four catch yawns more easily than adults.\nIII. Yawning can be triggered by reading about it.\nIV. Only mammals yawn.', ['I and II', 'I and III', 'II and IV', 'III and IV'], 1, 'I і III — у тексті. II — навпаки (рідко). IV — позіхають майже всі хребетні, включно з рибами.')
lt('Which two of the following statements can be inferred from the text?\nI. The oxygen theory does not explain why people yawn.\nII. Yawning has been observed before birth.\nIII. Brain cooling explains every type of yawn.\nIV. People yawn most often in extreme cold.', ['I and II', 'I and III', 'II and IV', 'III and IV'], 0, 'I і II. III — суперечить останньому абзацу; IV — суперечить другому.')
lt('Which of the following conclusions can most likely be drawn from the text?', ['Yawning is caused mainly by boredom.', 'Scientists have fully explained yawning.', 'Yawning is harmful to babies.', 'Yawning probably has more than one function.'], 3, '«yawning may have different functions at different stages of life».')

// 27–32 Graphs & tables
const SLEEP: Chart = { kind: 'bar', title: 'Average hours of sleep by age', unit: 'hours', labels: ['12', '14', '16', '18'], series: [{ name: 'School nights', values: [9.0, 8.2, 7.1, 6.8] }, { name: 'Weekend nights', values: [9.6, 9.3, 8.9, 8.4] }] }
const TRAINS: Chart = { kind: 'table', title: 'Train tickets sold', unit: 'thousands', labels: ['Jan', 'Feb', 'Mar', 'Apr'], series: [{ name: 'First class', values: [12, 10, 14, 16] }, { name: 'Second class', values: [88, 70, 96, 104] }] }
const gr = (chart: Chart, set: string, q: string, options: O, ans: number, ex: string) => add('gap_graphs', q, options, ans, ex, { chart, set })
gr(SLEEP, 'gm1-gr1', 'At which age is the difference between weekend and school-night sleep the largest?', ['12', '14', '16', '18'], 2, 'Різниця: 0.6 / 1.1 / 1.8 / 1.6 → найбільша у 16.')
gr(SLEEP, 'gm1-gr1', 'By how many hours does school-night sleep fall between the ages of 12 and 18?', ['1.8', '2.2', '2.6', '3.0'], 1, '9.0 − 6.8 = 2.2.')
gr(SLEEP, 'gm1-gr1', 'For how many of the age groups is weekend sleep at least 9 hours?', ['0', '1', '2', '3'], 2, '9.6 і 9.3 — так; 8.9 і 8.4 — ні.')
gr(TRAINS, 'gm1-gr2', 'In which month was the share of first-class tickets among all tickets sold the highest?', ['January', 'February', 'March', 'April'], 3, '12/100 = 12 %; 10/80 = 12.5 %; 14/110 ≈ 12.7 %; 16/120 ≈ 13.3 %.')
gr(TRAINS, 'gm1-gr2', 'How many tickets were sold in total in the four months?', ['390,000', '400,000', '410,000', '420,000'], 2, '100 + 80 + 110 + 120 = 410 тис.')
gr(TRAINS, 'gm1-gr2', 'By approximately what percentage did second-class sales in April exceed those in January?', ['16 %', '18 %', '20 %', '22 %'], 1, '(104 − 88)/88 = 16/88 ≈ 18 %.')

// 33–38 Comparing values
const cv = (cond: string, l: string, r: string, ans: number, ex: string) => add('gap_compare', `${cond ? `${cond}\n` : 'Compare the two values.\n'}Left: ${l}\nRight: ${r}`, COMPARE_OPTIONS, ans, ex)
cv('Lucy saved 15% of her monthly income of 30,000 CZK.', 'the amount she saved', '4,000 CZK', 0, '0.15 × 30 000 = 4 500 > 4 000.')
cv('A square and a circle have the same perimeter.', 'the area of the square', 'the area of the circle', 1, 'За однакового периметра коло має найбільшу площу.')
cv('', '3/8 of 64', '5/6 of 30', 1, '24 < 25.')
cv('p is a prime number greater than 2.', 'the remainder when p is divided by 2', '1', 2, 'Просте > 2 завжди непарне → остача 1.')
cv('x > 1', 'x³', 'x²', 0, 'Для x > 1: x³ = x · x² > x².')
cv('a and b are integers and a · b = 12.', 'a + b', '7', 3, '3 + 4 = 7; 2 + 6 = 8; (−3) + (−4) = −7 — залежить.')

// 39–40 Enough information?
const su = (q: string, s1: string, s2: string, ans: number, ex: string) => add('gap_sufficiency', `Is the information sufficient to answer the question?\n${q}\n(1) ${s1}\n(2) ${s2}`, SUFFICIENCY_OPTIONS, ans, ex)
su('Is the positive integer m odd?', 'm + 3 is even.', '2m is even.', 0, '(1): m + 3 парне → m непарне. (2): 2m парне завжди — нічого не каже.')
su('How many pupils are in class 3B?', 'If 4 pupils left class 3B, there would be 24 pupils in it.', 'Class 3B has 2 more pupils than class 3A, which has 26 pupils.', 3, '(1): 28. (2): 28. Кожне окремо достатнє.')

// 41–45 Maths (no calculator)
add('gap_maths', 'Jane walks at 5 km/h. Tom starts 30 minutes later from the same place and cycles along the same route at 15 km/h. How long after starting will Tom catch up with Jane?', ['10 minutes', '15 minutes', '20 minutes', '30 minutes'], 1, 'За 30 хв Джейн пройде 2.5 км; Том наближається на 10 км/год → 2.5/10 = 0.25 год = 15 хв.')
add('gap_maths', 'What is 40% of 25% of 600?', ['24', '50', '60', '150'], 2, '25% від 600 = 150; 40% від 150 = 60.')
add('gap_maths', 'The sum of three consecutive integers is 72. What is the largest of them?', ['25', '26', '27', '28'], 0, '23 + 24 + 25 = 72.')
add('gap_maths', 'ABCD is a square with sides of 6 cm. K is the midpoint of side AB. What is the area of triangle KCD?', ['9 cm²', '12 cm²', '18 cm²', '24 cm²'], 2, 'Основа CD = 6, висота = 6 → 6 · 6 / 2 = 18 (половина квадрата).')
add('gap_maths', 'If 2^(x + 1) = 32, what is x?', ['4', '5', '6', '16'], 0, '32 = 2⁵ → x + 1 = 5 → x = 4.')

// 46–48 Mathematising
add('gap_word_problems', 'Every week a shop sells s shirts at 400 CZK each and t pairs of trousers at 700 CZK each. Its weekly income from shirts and trousers together is 10,000 CZK higher than its income from trousers alone. Which equation describes this situation?', ['400s + 700t = 10,000', '700t − 400s = 10,000', '1,100(s + t) = 10,000', '400s = 10,000'], 3, '(400s + 700t) − 700t = 400s = 10 000.')
add('gap_word_problems', 'Which expression should replace the question mark so that the equality holds for every x?\nx² − 9 = (x − 3) · ?', ['x − 3', 'x + 3', 'x + 9', '3 − x'], 1, 'Різниця квадратів: x² − 9 = (x − 3)(x + 3).')
add('gap_word_problems', 'The functions are defined as f(x) = 3x + 2 and g(x) = f(x) − 5. What is g(4)?', ['9', '11', '12', '14'], 0, 'f(4) = 14; g(4) = 14 − 5 = 9.')

// 49–54 Logic (verified by exhaustive search: 20 possible orders)
const RACE = { title: 'The race', text:
`Six runners — A, B, C, D, E and F — finished a race. There were no ties.
• B finished immediately before D.
• E finished somewhere ahead of C.
• F finished either first or last.
• A did not finish third.` }
const RACE_GRID: Grid = { rows: ['A', 'B', 'C', 'D', 'E', 'F'], cols: ['1st', '2nd', '3rd', '4th', '5th', '6th'] }
const lg = (q: string, options: O, ans: number, ex: string) => add('gap_logic', q, options, ans, ex, { passage: RACE, grid: RACE_GRID, set: 'gm1-race' })
lg('Which of the following must be true?', ['E did not finish last.', 'A did not finish first.', 'D did not finish second.', 'F finished first.'], 0, 'E має бути попереду C, тож не може бути останнім. Інші твердження можуть бути хибними.')
lg('If C finished second, who finished first?', ['A', 'B', 'E', 'F'], 2, 'E мусить бути попереду C → E перший (F тоді останній).')
lg('Which of the following runners could NOT have finished third?', ['B', 'C', 'D', 'F'], 3, 'F — лише перший або останній. (A теж ні, але його немає серед варіантів.)')
lg('In how many different positions could D have finished?', ['3', '4', '5', '6'], 2, 'D не може бути першим (B має бути одразу перед ним) — тож позиції 2–6: п’ять.')
lg('If E finished fifth, which of the following must be true?', ['C finished fourth.', 'B finished first.', 'A finished second.', 'F finished first.'], 3, 'E п’ятий → C шостий → F може бути лише першим.')
lg('If B finished first, in which positions could C have finished?', ['only 4th', 'only 5th', '4th or 5th', '3rd, 4th or 5th'], 2, 'B1, D2; F — шостий; E перед C; A не третій → C четвертий або п’ятий.')

export const SEALED_GAP_MOCK: McqItem[] = items
