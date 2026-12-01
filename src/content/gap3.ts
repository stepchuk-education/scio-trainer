import type { McqItem } from '../lib/items'
import type { Chart, Grid } from './gap2'

/** GAP practice bank — extra items in the real format (logic keys verified by exhaustive search). */
type O = [string, string, string, string]
type A = 0 | 1 | 2 | 3
const out: McqItem[] = []
let k = 0
const add = (type: string, week: number, stem: string, options: O, answer: number, explain: string, extra: Partial<McqItem> = {}) =>
  out.push({ id: `gx-${String(++k).padStart(2, '0')}`, type, week, stem, options, answer: answer as A, explain, ...extra })

// ── Odd part (week 1)
const OP = 'Which of the following parts of the text is NOT consistent with its overall meaning?'
const odd = (title: string, parts: string[], ans: number, ex: string) => add('gap_odd_part', 1, OP, ['A', 'B', 'C', 'D'], ans, ex, { passage: { title, parts } })
odd('Breakfast', ['Many people believe that breakfast is the most important meal of the day.', 'However, recent studies show that skipping breakfast does not necessarily lead to weight gain.', 'In fact, some people who skip breakfast eat fewer calories overall.', 'This proves that everyone who eats breakfast will gain weight.'], 3, 'D — надмірне узагальнення, якого текст не підтримує.')
odd('Recycling glass', ['Glass can be recycled again and again without losing quality.', 'Recycling glass saves energy, because melting old glass requires lower temperatures.', 'Unfortunately, recycled glass is always weaker and must be thrown away after one use.', 'Many countries therefore collect glass separately.'], 2, 'C суперечить A (без втрати якості).')
odd('Learning music', ['Learning to play an instrument has no effect on the brain.', 'Studies show that musicians often have better memory and attention.', 'Music lessons can also improve children’s language skills.', 'Some researchers believe that these benefits last into old age.'], 0, 'A суперечить B–D.')
odd('Desert life', ['Deserts receive very little rain.', 'Many desert plants store water in their leaves or stems.', 'Because water is so plentiful, desert animals rarely need to drink.', 'Some animals get almost all their water from the food they eat.'], 2, 'C суперечить A (води мало).')

// ── Short texts (week 3)
const st = (text: string, q: string, options: O, ans: number, ex: string) => add('gap_short_texts', 3, q, options, ans, ex, { passage: { text } })
st('Every member of the hiking club owns a pair of walking boots. Some members of the hiking club also own a tent.', 'Which of the following statements must be true?', ['Some people who own walking boots also own a tent.', 'Everyone who owns a tent is a member of the club.', 'All owners of walking boots are club members.', 'No tent owner owns walking boots.'], 0, 'Члени клубу з наметом мають і черевики.')
st('Last year, the town replaced half of its streetlights with LED lamps, which use 60% less electricity than the old lamps. The town’s electricity bill for streetlights fell by 30%.', 'Which of the following best explains why the bill fell by 30% rather than by 60%?', ['LED lamps last longer than old lamps.', 'Only half of the streetlights were replaced.', 'LED lamps produce a whiter light.', 'The old lamps were installed many years ago.'], 1, 'Половина ламп × 60% економії = 30%.')
st('Researchers found that students who sit in the front rows of a classroom get higher grades. They recommend that all students should sit at the front.', 'Which of the following, if true, most weakens the recommendation?', ['Front rows are closer to the board.', 'Some classrooms have only three rows.', 'Students who are already more motivated tend to choose the front rows.', 'Grades were measured at the end of the school year.'], 2, 'Альтернативне пояснення: мотивовані самі сідають попереду.')
st('If the museum receives the grant, it will open a new gallery. The museum did not open a new gallery.', 'Which of the following follows?', ['The museum received the grant.', 'The new gallery will open next year.', 'We cannot know anything about the grant.', 'The museum did not receive the grant.'], 3, 'Якщо грант → галерея. Галереї немає → гранту не було.')
st('In a survey, 70% of respondents said that they read books regularly. Yet bookshop sales in the region fell by 20% during the same period.', 'Which of the following, if true, best explains this apparent contradiction?', ['Most respondents borrow books from libraries or read e-books.', 'The survey was conducted online.', 'Most respondents were over 40.', 'Books were cheaper than in the previous year.'], 0, 'Читають, але не купують у книгарнях.')
st('Anna is older than Bára. Cyril is younger than Bára. Dana is older than Anna.', 'Which of the following statements must be true?', ['Anna is the oldest of the four.', 'Dana is older than Cyril.', 'Bára is the youngest of the four.', 'Cyril is older than Anna.'], 1, 'Dana > Anna > Bára > Cyril.')

// ── Graphs (week 5)
const BOOKS: Chart = { kind: 'line', title: 'Books borrowed from a city library', unit: 'thousands', labels: ['2020', '2021', '2022', '2023', '2024'], series: [{ name: 'Printed books', values: [50, 46, 44, 40, 38] }, { name: 'E-books', values: [10, 18, 24, 30, 34] }] }
const CINEMA: Chart = { kind: 'bar', title: 'Average price of a cinema ticket', unit: 'CZK', labels: ['2019', '2020', '2021', '2022', '2023'], series: [{ name: 'Price', values: [150, 160, 168, 176, 198] }] }
const gr = (chart: Chart, set: string, q: string, options: O, ans: number, ex: string) => add('gap_graphs', 5, q, options, ans, ex, { chart, set })
gr(BOOKS, 'gx-books', 'In which year was the total number of books borrowed the highest?', ['2021', '2022', '2023', '2024'], 3, 'Разом: 60, 64, 68, 70, 72 → 2024.')
gr(BOOKS, 'gx-books', 'In which year did e-books first make up more than 40% of all borrowings?', ['2021', '2022', '2023', '2024'], 2, '2022: 24/68 ≈ 35 %; 2023: 30/70 ≈ 43 %.')
gr(BOOKS, 'gx-books', 'By how many thousand did borrowings of printed books fall between 2020 and 2024?', ['10', '12', '14', '16'], 1, '50 − 38 = 12.')
gr(CINEMA, 'gx-cinema', 'By approximately what percentage did the price rise between 2019 and 2023?', ['24 %', '28 %', '32 %', '48 %'], 2, '(198 − 150)/150 = 48/150 = 32 %.')
gr(CINEMA, 'gx-cinema', 'Between which two consecutive years did the price rise the most?', ['2019–2020', '2020–2021', '2021–2022', '2022–2023'], 3, 'Прирости: 10, 8, 8, 22.')
gr(CINEMA, 'gx-cinema', 'What was the average ticket price over the five years?', ['About 170 CZK', 'About 172 CZK', 'About 176 CZK', 'About 180 CZK'], 0, '(150 + 160 + 168 + 176 + 198)/5 = 852/5 ≈ 170.')

// ── Logic (week 7) — 6 possible arrangements
const DENTIST = { title: 'Appointments', text:
`Five friends — Kate, Leo, Mia, Nora and Oscar — each have a dentist’s appointment on a different day from Monday to Friday.
• Leo’s appointment is on Tuesday, Wednesday or Thursday.
• Mia’s appointment is the day after Kate’s.
• Nora’s appointment is earlier in the week than Oscar’s.` }
const DGRID: Grid = { rows: ['Kate', 'Leo', 'Mia', 'Nora', 'Oscar'], cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] }
const lg = (q: string, options: O, ans: number, ex: string) => add('gap_logic', 7, q, options, ans, ex, { passage: DENTIST, grid: DGRID, set: 'gx-dentist' })
lg('Who could have the appointment on Monday?', ['Only Nora', 'Only Kate', 'Kate or Nora', 'Kate, Nora or Leo'], 2, 'Leo — лише вт–чт; Mia — після Kate; Oscar — після Nora. Залишаються Kate або Nora.')
lg('Which of the following must be true?', ['Oscar’s appointment is not on Monday.', 'Leo’s appointment is on Wednesday.', 'Kate’s appointment is on Monday.', 'Mia’s appointment is on Friday.'], 0, 'Nora мусить бути раніше за Oscar → Oscar не в понеділок.')
lg('If Oscar’s appointment is on Tuesday, who has the appointment on Friday?', ['Kate', 'Leo', 'Mia', 'Nora'], 2, 'Nora — пн, Oscar — вт; Kate і Mia поспіль → чт–пт; Leo — ср.')
lg('If Mia’s appointment is on Tuesday, which of the following could be true?', ['Nora’s appointment is on Wednesday.', 'Leo’s appointment is on Friday.', 'Oscar’s appointment is on Thursday.', 'Kate’s appointment is on Wednesday.'], 0, 'Kate пн, Mia вт; Oscar — пт (після Nora); Nora і Leo — ср/чт у будь-якому порядку.')
lg('If Leo’s appointment is on Wednesday, how many different arrangements are possible?', ['1', '2', '3', '4', ], 1, 'Kate–Mia: пн–вт (тоді Nora чт, Oscar пт) або чт–пт (тоді Nora пн, Oscar вт).')
lg('On how many different days could Kate’s appointment be?', ['2', '3', '4', '5'], 2, 'Пн, вт, ср або чт (не п’ятниця — Mia мусить бути наступного дня).')

export const GAP_ITEMS_3: McqItem[] = out
