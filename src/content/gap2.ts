import type { McqItem } from '../lib/items'

/** GAP task types for weeks 2–7. Original items; maths keys double-checked. */
type O = [string, string, string, string]
const pad = (n: number) => String(n).padStart(2, '0')

// ───── Analogies (week 2) — real format: two gaps, choose the pair that fills both ─────
// "X : ___ = ___ : Y" with option "p – q" means X : p = q : Y (the order of the words matters)
const ANALOGIES: [string, O, number, string][] = [
  ['THIRST : ______ = ______ : FOOD', ['water – hunger', 'drink – plate', 'desert – famine', 'water – plate'], 0, 'Спрага : вода (те, що її вгамовує) = голод : їжа.'],
  ['______ : PAGE = ______ : PETAL', ['book – flower', 'letter – leaf', 'paper – rose', 'chapter – stem'], 0, 'Ціле : частина. Книга : сторінка = квітка : пелюстка.'],
  ['SURGEON : ______ = ______ : BRUSH', ['scalpel – painter', 'hospital – canvas', 'patient – artist', 'operation – colour'], 0, 'Фахівець : його інструмент.'],
  ['TIMID : ______ = GENEROUS : ______', ['brave – mean', 'shy – mean', 'quiet – rich', 'fear – gift'], 0, 'Антоніми: timid ↔ brave, generous ↔ mean.'],
  ['______ : DROUGHT = FOOD : ______', ['rain – famine', 'sun – feast', 'cloud – meal', 'desert – farm'], 0, 'Нестача дощу = посуха; нестача їжі = голод.'],
  ['WHISPER : ______ = ______ : DOWNPOUR', ['shout – drizzle', 'quiet – storm', 'speak – cloud', 'secret – flood'], 0, 'Слабка форма : сильна. Шепіт : крик = мряка : злива.'],
  ['ARCHIPELAGO : ______ = ______ : STAR', ['island – constellation', 'sea – sky', 'map – night', 'ocean – planet'], 0, 'Група : елемент. Архіпелаг : острів = сузір’я : зоря.'],
  ['______ : TEMPERATURE = SCALE : ______', ['thermometer – weight', 'heat – kilogram', 'fever – balance', 'degree – measure'], 0, 'Прилад : що вимірює.'],
  ['ACORN : ______ = ______ : BUTTERFLY', ['oak – caterpillar', 'tree – wing', 'forest – insect', 'squirrel – flower'], 0, 'Рання стадія : доросла форма. Жолудь : дуб = гусінь : метелик.'],
  ['DILIGENT : ______ = ______ : HONESTY', ['diligence – honest', 'lazy – liar', 'work – truthful', 'effort – lie'], 0, 'Прикметник : іменник від нього. diligent : diligence = honest : honesty.'],
  ['______ : ORCHESTRA = PLAYER : ______', ['musician – team', 'conductor – coach', 'violin – ball', 'concert – match'], 0, 'Учасник : група.'],
  ['OBSOLETE : ______ = ______ : ANCIENT', ['modern – contemporary', 'old – new', 'useless – historic', 'broken – recent'], 0, 'Антоніми: obsolete ↔ modern, contemporary ↔ ancient.'],
  ['AUTHOR : ______ = ______ : SYMPHONY', ['novel – composer', 'reader – audience', 'pen – piano', 'library – concert'], 0, 'Творець : твір. author : novel = composer : symphony.'],
  ['______ : FISH = PACK : ______', ['school – wolves', 'water – forest', 'net – hunter', 'shoal – sheep'], 0, 'Назва групи : тварини. school (косяк) : fish = pack : wolves. (Зграя овець — flock.)'],
  ['CAUTIOUS : ______ = ______ : HUMBLE', ['reckless – arrogant', 'careful – arrogant', 'slow – shy', 'risk – pride'], 0, 'Антоніми: cautious ↔ reckless, arrogant ↔ humble.'],
  ['INK : ______ = ______ : PENCIL', ['pen – graphite', 'paper – eraser', 'blue – wood', 'write – draw'], 0, 'Речовина, що пише : інструмент. ink : pen = graphite : pencil.'],
  ['______ : HUNGER = DRINK : ______', ['eat – thirst', 'food – water', 'meal – glass', 'starve – dry'], 0, 'Дія : потреба, яку вона задовольняє.'],
  ['LIBRARY : ______ = ______ : PAINTINGS', ['books – gallery', 'reader – artist', 'quiet – museum', 'shelf – frame'], 0, 'Місце : що там зберігається.'],
  ['______ : WINTER = HEAT : ______', ['cold – summer', 'snow – sun', 'December – June', 'ice – fire'], 0, 'Типова ознака : сезон.'],
  ['MERCILESS : ______ = ______ : CARE', ['mercy – careless', 'cruel – careful', 'kind – attention', 'pity – worried'], 0, 'Прикметник «без X» : X. merciless (без mercy) = careless (без care).'],
]

// ───── Synonym + antonym (week 2): both must be right ─────
const SYN_ANT: [string, O, number, O, number, string][] = [
  ['The committee gave its **unanimous** support to the plan.', ['united', 'partial', 'secret', 'careful'], 0, ['divided', 'total', 'official', 'quiet'], 0, 'unanimous = одностайний → united; протилежне — divided.'],
  ['She was **reluctant** to leave the party early.', ['unwilling', 'eager', 'angry', 'sure'], 0, ['eager', 'unwilling', 'sad', 'late'], 0, 'reluctant = unwilling; протилежне — eager. Зверни увагу: обидва слова є в обох списках — пастка.'],
  ['His **frugal** lifestyle allowed him to save a lot of money.', ['thrifty', 'lavish', 'healthy', 'busy'], 0, ['extravagant', 'economical', 'modest', 'simple'], 0, 'frugal = ощадливий (thrifty); протилежне — extravagant.'],
  ['The results of the study were **ambiguous**.', ['unclear', 'obvious', 'false', 'recent'], 0, ['clear-cut', 'vague', 'hidden', 'weak'], 0, 'ambiguous = неоднозначний (unclear); протилежне — clear-cut.'],
  ['The minister **concealed** the truth from the public.', ['hid', 'revealed', 'changed', 'told'], 0, ['disclosed', 'covered', 'forgot', 'denied'], 0, 'conceal = приховати (hide); протилежне — disclose.'],
  ['She is a **diligent** student who never misses a deadline.', ['hard-working', 'lazy', 'clever', 'quiet'], 0, ['lazy', 'careful', 'busy', 'bright'], 0, 'diligent = старанний; протилежне — lazy.'],
  ['The **scarcity** of water is a serious problem in the region.', ['shortage', 'abundance', 'quality', 'cost'], 0, ['abundance', 'lack', 'pollution', 'price'], 0, 'scarcity = нестача (shortage); протилежне — abundance.'],
  ['The new rules met a **hostile** reaction from the workers.', ['unfriendly', 'warm', 'sudden', 'quiet'], 0, ['friendly', 'aggressive', 'slow', 'loud'], 0, 'hostile = ворожий; протилежне — friendly.'],
  ['He took a **temporary** job while looking for something better.', ['short-term', 'permanent', 'difficult', 'boring'], 0, ['permanent', 'brief', 'new', 'easy'], 0, 'temporary = тимчасовий; протилежне — permanent.'],
  ['Don’t worry about such a **trivial** matter.', ['insignificant', 'crucial', 'funny', 'private'], 0, ['crucial', 'minor', 'strange', 'public'], 0, 'trivial = дрібний; протилежне — crucial.'],
  ['The region is known for its **abundant** wildlife.', ['plentiful', 'scarce', 'dangerous', 'seasonal'], 0, ['scarce', 'ample', 'exotic', 'regular'], 0, 'abundant = рясний (plentiful); протилежне — scarce.'],
  ['I appreciate your **candid** opinion.', ['frank', 'secret', 'polite', 'gentle'], 0, ['evasive', 'honest', 'harsh', 'brief'], 0, 'candid = відвертий (frank); протилежне — evasive (ухильний).'],
  ['The country has a **robust** economy.', ['strong', 'weak', 'small', 'modern'], 0, ['fragile', 'sturdy', 'large', 'rich'], 0, 'robust = міцний; протилежне — fragile.'],
  ['The ceremony will **commence** at noon.', ['begin', 'end', 'continue', 'pause'], 0, ['conclude', 'start', 'stop briefly', 'prepare'], 0, 'commence = розпочатися; протилежне — conclude.'],
]

// ───── Odd part (week 1) — extra items with the odd part early in the text ─────
const ODD_EXTRA: [string, [string, string, string, string], number, string][] = [
  ['Volunteering', ['Volunteering is usually a waste of time for the volunteers themselves.', 'Studies show that volunteers often report higher life satisfaction than non-volunteers.', 'Helping others can also reduce stress and give people a sense of purpose.', 'In addition, many employers value volunteering experience.'], 0, 'A суперечить B–D, які описують користь волонтерства для самих волонтерів.'],
  ['Antarctica', ['Antarctica is the coldest continent on Earth.', 'Because of its mild climate, many families live there permanently.', 'In fact, only a few thousand scientists stay there, mostly during the summer.', 'Their research stations study climate, ice and wildlife.'], 1, 'B суперечить A (найхолодніший континент) і C (лише кілька тисяч науковців).'],
  ['Reading on screens', ['Many people now read the news on their phones.', 'Because people read more slowly and carefully on screens, they usually remember more.', 'However, several studies suggest that understanding of long texts is better on paper.', 'Researchers think that screen readers tend to skim and skip parts of the text.'], 1, 'B суперечить C і D (на екранах швидко переглядають і розуміють гірше).'],
  ['Honey', ['Honey spoils within a few days, so it must always be kept in the fridge.', 'Archaeologists have found pots of honey in ancient Egyptian tombs.', 'Remarkably, the honey was still edible after thousands of years.', 'Its low water content and acidity prevent bacteria from growing.'], 0, 'A суперечить C і D: мед зберігається тисячоліттями.'],
]

// ───── Short texts — critical reading (week 3) ─────
const SHORT: [string, string, O, number, string][] = [
  ['Since the city introduced a congestion charge, the number of cars entering the centre has fallen by 30%, and air quality in the centre has improved. The mayor concludes that the charge has improved air quality.', 'Which statement, if true, most weakens the mayor’s conclusion?', ['During the same period, all diesel buses in the centre were replaced by electric ones.', 'Many drivers say the congestion charge is unfair to people who live outside the city.', 'The charge is higher than in most other European cities of a similar size.', 'Air quality in the centre is measured every hour at several different stations.'], 0, 'Інша можлива причина покращення (електробуси) послаблює висновок.'],
  ['All members of the chess club are students. Some students play the violin.', 'Which statement must be true?', ['Some chess club members play the violin.', 'All violinists are students.', 'Every member of the chess club is a student.', 'No chess club member plays the violin.'], 2, 'З тексту випливає лише те, що всі члени клубу — студенти. Про скрипку для членів клубу нічого не відомо.'],
  ['A study found that people who drink coffee every day live longer on average than people who do not. Therefore, drinking coffee makes people live longer.', 'What is the main weakness of this argument?', ['It assumes that a connection between two things proves that one causes the other.', 'It relies on a study that included too few people to be reliable.', 'It ignores the fact that many people drink tea instead of coffee.', 'Its conclusion contradicts the result of the study it describes.'], 0, 'Кореляція ≠ причинність.'],
  ['Either the meeting is on Monday or it is on Tuesday. The meeting is not on Monday.', 'Which statement follows?', ['The meeting is on Wednesday.', 'The meeting is on Tuesday.', 'There is no meeting this week.', 'We cannot know when the meeting is.'], 1, 'Або A, або B; не A → B.'],
  ['In a one-year pilot, ten schools moved to a four-day week. Students’ test scores did not change, but attendance rose by 8%.', 'Which conclusion is best supported by the text?', ['The four-day week did not harm test results in the pilot schools.', 'Students learned more in four days than in five.', 'All schools should adopt a four-day week.', 'Teachers prefer a four-day week.'], 0, 'Лише A прямо випливає з даних (оцінки не змінилися).'],
  ['Mark is taller than Jan. Jan is taller than Petr. Ondra is shorter than Mark.', 'Which statement must be true?', ['Mark is the tallest of the four.', 'Ondra is taller than Petr.', 'Jan is taller than Ondra.', 'Petr is the shortest of the four.'], 0, 'Mark > Jan > Petr і Mark > Ondra → Mark найвищий. Про Ondra відносно інших невідомо.'],
  ['Most people who buy electric cars live in cities. Therefore, most people who live in cities buy electric cars.', 'What is wrong with this reasoning?', ['It reverses the relationship between the two groups.', 'It uses outdated information.', 'It ignores the price of electric cars.', 'Nothing — the reasoning is correct.'], 0, '«Більшість A — це B» не означає «більшість B — це A».'],
  ['If it rains, the football match is cancelled. The match was not cancelled.', 'Which statement follows?', ['It rained.', 'It did not rain.', 'The match was played indoors.', 'We cannot know whether it rained.'], 1, 'Якщо дощ → скасування. Не скасували → дощу не було.'],
]

// ───── Long text (week 5) ─────
const LONG_TEXT = { title: 'The placebo effect', text:
`A placebo is a treatment with no active ingredient — for example, a sugar pill. Surprisingly, patients who take a placebo often report that they feel better. This phenomenon, known as the placebo effect, has been documented in hundreds of studies, particularly for conditions such as pain, nausea and anxiety.
Scientists believe that the effect is largely caused by expectation. When patients believe that a treatment will help, the brain may release natural painkillers, such as endorphins. Brain scans have shown that people who expect relief from a placebo show reduced activity in areas of the brain associated with pain.
The details of a treatment can also matter. In several experiments, two placebo pills were more effective than one, and injections were more effective than pills. Even the colour of the pill appears to influence results: blue pills tend to be more effective as sleeping aids, while red pills are often seen as more stimulating.
Perhaps most surprisingly, placebos can work even when patients know they are taking one. In a study of patients with a common digestive disorder, those who were openly given placebo pills — and told that they contained no medicine — reported greater improvement than a group who received no treatment at all.
However, researchers warn against exaggerating these findings. Placebos can reduce symptoms that patients feel, such as pain, but there is little evidence that they can cure diseases, shrink tumours or kill infections. For this reason, they should never replace effective medical treatment.` }
const LONG_QS: [string, O, number, string][] = [
  ['According to the text, what mainly causes the placebo effect?', ['The patient’s expectations', 'A hidden active ingredient', 'The doctor’s experience', 'The patient’s age'], 0, '«largely caused by expectation».'],
  ['What did brain scans show?', ['Reduced activity in pain-related areas', 'Increased activity in all areas', 'No change in the brain', 'Damage caused by sugar pills'], 0, 'Знижена активність у ділянках, пов’язаних з болем.'],
  ['Which two of the following statements are true according to the text?\nI. Two placebo pills tended to work better than one.\nII. Placebos have been shown to shrink tumours.\nIII. Blue pills tend to work better as sleeping aids.\nIV. Placebos work only when patients do not know about them.', ['I and II', 'I and III', 'II and IV', 'III and IV'], 1, 'I і III прямо в тексті. II — навпаки (немає доказів). IV — спростовано дослідженням з відкритим плацебо.'],
  ['What is surprising about the study described in paragraph 4?', ['The placebo worked although patients knew it was a placebo.', 'The patients were not told anything.', 'The placebo cured the disorder completely.', 'No patients improved.'], 0, 'Плацебо діяло навіть відкрито.'],
  ['Which statement would the writer most likely agree with?', ['Placebos can ease symptoms but should not replace real treatment.', 'Placebos can cure most diseases.', 'Placebos only work on children.', 'Doctors should prescribe placebos instead of medicine.'], 0, 'Останній абзац.'],
  ['The word “documented” in paragraph 1 is closest in meaning to …', ['recorded', 'questioned', 'invented', 'forgotten'], 0, 'documented = зафіксований (recorded).'],
]

// ───── Graphs & tables (week 5) ─────
export interface Chart { kind: 'bar' | 'line' | 'table'; title: string; unit?: string; labels: string[]; series: { name: string; values: number[] }[] }
const CHARTS: { chart: Chart; qs: [string, O, number, string][] }[] = [
  { chart: { kind: 'bar', title: 'Visitors to a city museum', unit: 'thousands', labels: ['2019', '2020', '2021', '2022', '2023', '2024'], series: [{ name: 'Visitors', values: [120, 40, 65, 95, 130, 150] }] },
    qs: [
      ['In which year did the number of visitors first exceed the 2019 level?', ['2022', '2023', '2024', 'Never'], 1, '2023: 130 > 120.'],
      ['By approximately what percentage did visitors fall from 2019 to 2020?', ['33%', '50%', '67%', '80%'], 2, '(120 − 40) / 120 = 80/120 ≈ 67%.'],
      ['What was the average number of visitors per year in 2021–2023?', ['About 80,000', 'About 90,000', 'About 97,000', 'About 105,000'], 2, '(65 + 95 + 130) / 3 = 290 / 3 ≈ 96.7 тис.'],
      ['Between which two consecutive years was the increase largest?', ['2020–2021', '2021–2022', '2022–2023', '2023–2024'], 2, 'Прирости: 25, 30, 35, 20 → найбільший 2022–2023.'],
    ] },
  { chart: { kind: 'line', title: 'Average monthly temperature', unit: '°C', labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], series: [{ name: 'Town A', values: [-2, 0, 5, 10, 15, 19] }, { name: 'Town B', values: [3, 4, 7, 11, 14, 17] }] },
    qs: [
      ['In how many of the six months was Town B warmer than Town A?', ['2', '3', '4', '5'], 2, 'Січ, лют, бер, квіт — B тепліше; трав і черв — A.'],
      ['In which month was the difference between the towns greatest?', ['January', 'March', 'May', 'June'], 0, 'Січень: 3 − (−2) = 5 °C.'],
      ['How much greater was the rise in temperature from January to June in Town A than in Town B?', ['3 °C', '5 °C', '7 °C', '9 °C'], 2, 'A: 19 − (−2) = 21; B: 17 − 3 = 14; різниця 7.'],
      ['What was the average temperature in Town A over the six months?', ['About 7.8 °C', 'About 8.5 °C', 'About 9.4 °C', 'About 10.5 °C'], 0, '(−2 + 0 + 5 + 10 + 15 + 19) / 6 = 47 / 6 ≈ 7.8.'],
    ] },
  { chart: { kind: 'table', title: 'Students choosing each optional subject', unit: 'students', labels: ['Maths', 'Biology', 'History', 'Art'], series: [{ name: 'Year 1', values: [40, 25, 20, 15] }, { name: 'Year 2', values: [30, 35, 25, 10] }, { name: 'Year 3', values: [24, 36, 22, 38] }] },
    qs: [
      ['In which subject did the number of students increase every year?', ['Maths', 'Biology', 'History', 'Art'], 1, 'Biology: 25 → 35 → 36.'],
      ['Approximately what percentage of Year 3 students chose Art?', ['22%', '25%', '28%', '32%'], 3, 'Year 3 разом: 24 + 36 + 22 + 38 = 120; 38/120 ≈ 31.7%.'],
      ['How many students chose Maths in total across the three years?', ['94', '98', '104', '108'], 0, '40 + 30 + 24 = 94.'],
      ['In which year group did Biology account for the largest share of students?', ['Year 1', 'Year 2', 'Year 3', 'The same in all years'], 1, 'Y1: 25/100 = 25%; Y2: 35/100 = 35%; Y3: 36/120 = 30%.'],
    ] },
]

// ───── Comparing values (week 3) — fixed answers ─────
export const COMPARE_OPTIONS: O = ['The value on the left is greater', 'The value on the right is greater', 'The two values are equal', 'It cannot be determined which value is greater']
const COMPARE: [string, string, string, number, string][] = [
  ['', '3/4', '0.7', 0, '3/4 = 0.75 > 0.7.'],
  ['x > 0', 'x', 'x²', 3, 'x = 0.5 → x > x²; x = 2 → x² > x. Залежить від x.'],
  ['', '25% of 80', '80% of 25', 2, 'Обидва = 20.'],
  ['', '(−3)²', '−3²', 0, '(−3)² = 9, а −3² = −9 (степінь до мінуса).'],
  ['n is an integer', 'n', '−n', 3, 'n = 2 → A більше; n = −2 → B більше; n = 0 → рівні.'],
  ['', '2¹⁰', '1,000', 0, '2¹⁰ = 1024.'],
  ['', '√50', '7', 0, '7² = 49 < 50, тож √50 > 7.'],
  ['a < 0', 'a³', 'a²', 1, 'a³ < 0 (від’ємне), a² > 0.'],
  ['', '1/3 + 1/4', '2/7', 0, '1/3 + 1/4 = 7/12 ≈ 0.58 > 2/7 ≈ 0.29. Пастка: дроби не додаються «чисельник + чисельник».'],
  ['', 'the number of seconds in one hour', '3,600', 2, '60 × 60 = 3600.'],
  ['x² = 16', 'x', '4', 3, 'x може бути 4 або −4.'],
  ['', '0.1 × 0.1', '0.1 + 0.1', 1, '0.01 < 0.2.'],
  ['', 'the average of 4, 6 and 8', 'the average of 5 and 7', 2, 'Обидва = 6.'],
  ['A rectangle has a perimeter of 20 cm.', 'its area in cm²', '25', 3, 'Площа ≤ 25 (25 лише для квадрата 5×5). Може бути меншою або рівною → неможливо визначити.'],
  ['0 < x < 1', '1/x', 'x', 0, 'Для 0 < x < 1: 1/x > 1 > x.'],
  ['A shop raised the price of a jacket by 10% and later lowered the new price by 10%.', 'the original price', 'the final price', 0, 'Кінцева ціна = 1.1 × 0.9 = 0.99 від початкової → початкова більша.'],
  ['In a triangle ABC, the interior angle at vertex A is 90° and the angle at vertex B is 50°.', 'the length of side AC', 'the length of side AB', 0, 'Проти більшого кута — більша сторона. Проти B (50°) — AC; проти C (40°) — AB. Отже AC > AB.'],
  ['x and y are positive integers and x + y = 10.', 'x', 'y', 3, 'x = 3, y = 7 або x = 7, y = 3 — залежить.'],
  ['', 'the number of days in February 2028', '29', 2, '2028 ділиться на 4 → високосний рік → 29 днів.'],
  ['A car travelled 120 km in 1.5 hours at a constant speed.', 'its speed in km/h', '75', 0, '120 / 1.5 = 80 > 75.'],
  ['', '0.55', '5/9', 1, '5/9 = 0.555… > 0.55.'],
  ['n is a positive integer.', 'n/(n + 1)', '(n + 1)/(n + 2)', 1, 'Дріб k/(k+1) зростає разом з k, тому правий завжди більший.'],
  ['', 'the largest prime number smaller than 30', '2⁵ − 3', 2, 'Найбільше просте < 30 — це 29; 2⁵ − 3 = 32 − 3 = 29.'],
  ['a > b > 0', 'b/a', 'a/b', 1, 'b/a < 1 < a/b.'],
]

// ───── Enough information? (week 4) — 4 fixed answers ─────
export const SUFFICIENCY_OPTIONS: O = ['Statement (1) alone is sufficient, but statement (2) alone is not', 'Statement (2) alone is sufficient, but statement (1) alone is not', 'Both statements together are sufficient, but neither alone is', 'Either statement alone is sufficient']
const SUFFICIENCY: [string, string, string, number, string][] = [
  ['What is the value of x?', '2x + 3 = 11', 'x² = 16', 0, '(1): x = 4. (2): x = 4 або −4 — недостатньо.'],
  ['Is the integer n even?', 'n² is even', 'n + 1 is odd', 3, '(1): квадрат парний лише для парного n. (2): n + 1 непарне → n парне. Кожне окремо достатнє.'],
  ['How old is Tom?', 'Tom is 5 years older than Eva.', 'Eva is half Tom’s age.', 2, 'Разом: T = E + 5, E = T/2 → T = 10. Окремо — ні.'],
  ['What is the area of the rectangle?', 'Its perimeter is 18 cm.', 'Its length is twice its width.', 2, 'Разом: 2(2w + w) = 18 → w = 3, l = 6, площа 18.'],
  ['What is the price of one apple?', '3 apples and 2 pears cost 13 CZK in total.', 'One pear costs 2 CZK.', 2, 'Разом: 3a + 4 = 13 → a = 3.'],
  ['Is x greater than y?', 'x − y = 3', 'x = 2y', 0, '(1): x = y + 3 > y. (2): якщо y < 0, то x < y — недостатньо.'],
  ['How many students are in the class?', 'There are 12 girls.', 'Boys make up 60% of the class.', 2, 'Разом: дівчата 40% = 12 → 30 учнів.'],
  ['What is the value of a + b?', 'a = 3 − b', 'a = 2', 0, '(1): a + b = 3. (2): b невідоме.'],
  ['On what day of the week was 1 March?', '8 March was a Friday.', '29 March was a Friday.', 3, '(1): 1 березня на 7 днів раніше → п’ятниця. (2): на 28 днів раніше → теж п’ятниця.'],
  ['Is the integer k divisible by 6?', 'k is divisible by 3.', 'k is divisible by 2.', 2, '6 = 2 × 3: потрібні обидві умови.'],
  ['What is the radius of the circle?', 'Its circumference is 10π cm.', 'Its area is 25π cm².', 3, '(1): 2πr = 10π → r = 5. (2): πr² = 25π → r = 5.'],
  ['What is the value of y?', 'y > 2', '3y = 12', 1, '(2): y = 4. (1) — безліч значень.'],
  ['Does the triangle have a right angle?', 'One of its angles is 40°.', 'Two of its angles add up to 90°.', 1, '(2): третій кут = 180 − 90 = 90°. (1) — недостатньо.'],
  ['How many pages does the book have?', 'Ana has read 40% of the book.', 'Ana has read 120 pages and has 180 pages left.', 1, '(2): 120 + 180 = 300. (1) без кількості сторінок — ні.'],
  ['How far is it from town A to town C?', 'The road from A to B is 5 km long.', 'Town B lies on the straight road between A and C, 3 km from C.', 2, 'Разом: 5 + 3 = 8 км. (2) без відстані A–B — ні.'],
]

// ───── Maths (week 6) — no calculator ─────
const MATHS: [string, O, number, string][] = [
  ['What is 15% of 240?', ['36', '38', '40', '42'], 0, '10% = 24, 5% = 12 → 36.'],
  ['Solve: 3(x − 2) = 2x + 5', ['5', '7', '9', '11'], 3, '3x − 6 = 2x + 5 → x = 11.'],
  ['What is 2/3 of 3/4?', ['1/2', '5/7', '6/7', '8/9'], 0, '2/3 × 3/4 = 6/12 = 1/2.'],
  ['A price is increased by 20% and then reduced by 20%. Compared with the original price, the final price is …', ['the same', '4% lower', '4% higher', '2% lower'], 1, '1.2 × 0.8 = 0.96 → на 4% нижче.'],
  ['The average of five numbers is 12. Four of them are 10, 11, 13 and 14. What is the fifth number?', ['12', '13', '14', '16'], 0, 'Сума = 60; 60 − 48 = 12.'],
  ['What is 0.25 × 0.4?', ['0.01', '0.1', '1', '0.65'], 1, '1/4 × 2/5 = 2/20 = 0.1.'],
  ['The angles of a triangle are in the ratio 2 : 3 : 4. What is the largest angle?', ['60°', '70°', '80°', '90°'], 2, '9 частин = 180° → 1 частина = 20° → 4 × 20 = 80°.'],
  ['What is 2⁵ × 2³ ÷ 2⁶?', ['1', '2', '4', '8'], 2, '2⁵⁺³⁻⁶ = 2² = 4.'],
  ['A rectangle measures 8 cm by 5 cm. A square has the same perimeter. What is the area of the square?', ['26 cm²', '36 cm²', '40 cm²', '42.25 cm²'], 3, 'Периметр 26 → сторона 6.5 → площа 42.25.'],
  ['If x/4 = 9/12, what is x?', ['3', '4', '6', '8'], 0, '9/12 = 3/4 → x = 3.'],
  ['Which is the largest?', ['3/5', '0.62', '61%', '5/8'], 3, '3/5 = 0.6; 0.62; 0.61; 5/8 = 0.625.'],
  ['What is (−2)³ + (−3)²?', ['−17', '−1', '1', '17'], 2, '−8 + 9 = 1.'],
  ['A circle has an area of 36π cm². What is its diameter?', ['6 cm', '12 cm', '18 cm', '36 cm'], 1, 'r² = 36 → r = 6 → d = 12.'],
  ['What is the sum of the solutions of x² − 5x + 6 = 0?', ['−5', '1', '5', '6'], 2, 'x = 2 або 3 → сума 5.'],
  ['12 is what percentage of 48?', ['4%', '25%', '36%', '40%'], 1, '12/48 = 1/4 = 25%.'],
]

// ───── Word problems (week 6) — real format: “mathematising” (text ↔ equations, expressions, functions) ─────
const WORD: [string, O, number, string][] = [
  ['Every day, Anna reads a pages and Ben reads b pages. In d days, Anna reads twice as many pages as Ben reads in 3 days. Which equation describes this situation?', ['ad = 6b', '2ad = 3b', 'a = 6bd', 'ad = 2b + 3'], 0, 'Бен за 3 дні: 3b; удвічі більше: 6b. Анна за d днів: ad.'],
  ['A taxi charges a fixed fee of 40 CZK plus 25 CZK per kilometre. Which expression gives the price, in CZK, of a ride of k kilometres?', ['25 + 40k', '40 + 25k', '65k', '(40 + 25)k'], 1, 'Фіксована частина 40 + 25 за кожен км.'],
  ['Which number should replace the question mark to make the equation valid for every x?\n3 · (x + ?) = 3x + 12', ['2', '3', '4', '12'], 2, '3x + 3·? = 3x + 12 → ? = 4.'],
  ['The functions are defined as f(x) = 2x − 1 and g(x) = x². What is the value of f(g(3))?', ['11', '17', '25', '35'], 1, 'g(3) = 9; f(9) = 18 − 1 = 17. (25 — це g(f(3)), пастка.)'],
  ['“A number increased by 5 equals two thirds of the number.” Which equation describes this sentence?', ['n + 5 = 2n/3', '3(n + 5) = n/2', 'n + 5 = 6n', '(n + 5)/3 = 2n'], 0, 'Число + 5 = дві третини числа: n + 5 = 2n/3.'],
  ['The length of a rectangle is 3 cm greater than its width w. The area of the rectangle is 40 cm². Which equation is correct?', ['2w + 3 = 40', 'w + w + 3 = 40', 'w(w + 3) = 40', '2(w + 3) = 40'], 2, 'Площа = ширина × довжина = w(w + 3).'],
  ['Which inequality describes the statement “The price p of a ticket is at least 200 CZK but less than 350 CZK”?', ['200 < p ≤ 350', '200 ≤ p ≤ 350', 'p < 200 or p ≥ 350', '200 ≤ p < 350'], 3, '«at least» = ≥ (включно), «less than» = < (не включно).'],
  ['If 3a = 2b and b = 12, what is the value of a + b?', ['16', '18', '20', '24'], 2, '3a = 24 → a = 8; 8 + 12 = 20.'],
  ['Which expression is equal to 2(x − 3) − (x − 5)?', ['x − 1', 'x − 11', 'x + 1', '3x − 11'], 0, '2x − 6 − x + 5 = x − 1. Пастка: мінус перед дужкою змінює обидва знаки.'],
  ['A phone plan costs 300 CZK a month plus 2 CZK for every minute over 100 minutes. If m > 100 is the number of minutes used, which expression gives the monthly price in CZK?', ['300 + 2m', '300 + 2(m − 100)', '2(300 + m − 100)', '300 + 2m − 100'], 1, 'Доплата лише за хвилини понад 100: 2(m − 100).'],
  ['The function f is defined as f(x) = x² − 3x. For which of the following values of x is f(x) = 10?', ['−5', '2', '5', '10'], 2, 'x² − 3x − 10 = 0 → (x − 5)(x + 2) = 0 → x = 5 або −2. Серед варіантів — 5.'],
  ['Peter is p years old. His mother is three times as old as Peter was 4 years ago. Which expression gives the mother’s age?', ['3p − 4', '3(p − 4)', '3p + 4', '(p − 4)/3'], 1, 'Вік Петра 4 роки тому: p − 4; утричі більше: 3(p − 4).'],
]

// ───── Logic puzzles (week 7) — with a scratch grid ─────
export interface Grid { rows: string[]; cols: string[] }
const LOGIC: { title: string; text: string; grid: Grid; qs: [string, O, number, string][] }[] = [
  { title: 'Five seats', grid: { rows: ['Ana', 'Ben', 'Cyril', 'Dana', 'Eva'], cols: ['1', '2', '3', '4', '5'] }, text:
`Five friends — Ana, Ben, Cyril, Dana and Eva — sit in a row of five seats numbered 1 to 5 from left to right.
• Dana sits in seat 3.
• Ben sits directly to the right of Ana.
• Eva does not sit at either end of the row.`,
    qs: [
      ['Who could sit in seat 1?', ['Only Ana', 'Only Cyril', 'Ana or Cyril', 'Eva'], 2, 'Можливі розсадки: Cyril–Eva–Dana–Ana–Ben або Ana–Ben–Dana–Eva–Cyril.'],
      ['Which statement must be true?', ['Eva sits next to Dana.', 'Ben sits in seat 5.', 'Ana sits next to Dana.', 'Cyril sits in seat 1.'], 0, 'Eva у місці 2 або 4 — обидва поруч із Dana (3).'],
      ['If Cyril sits in seat 5, who sits in seat 2?', ['Ana', 'Ben', 'Eva', 'Dana'], 1, 'Тоді Ana–Ben займають 1–2.'],
      ['How many different seating arrangements are possible?', ['1', '2', '3', '4'], 1, 'Пара Ana–Ben лише в 1–2 або 4–5; Eva — у вільному місці 2 чи 4.'],
      ['If we also know that Cyril sits to the left of Eva, who sits in seat 4?', ['Ana', 'Ben', 'Cyril', 'Eva'], 0, 'Лишається Cyril–Eva–Dana–Ana–Ben.'],
    ] },
  { title: 'Languages and pets', grid: { rows: ['Kate', 'Leo', 'Mia', 'Nick'], cols: ['French', 'German', 'Italian', 'Spanish', 'cat', 'dog', 'fish', 'parrot'] }, text:
`Four students — Kate, Leo, Mia and Nick — each study a different language (French, German, Italian or Spanish) and each has a different pet (a cat, a dog, a fish or a parrot).
• Kate studies Spanish.
• The student with the dog studies German.
• Leo has a cat.
• Nick has a parrot.
• The student with the fish does not study Italian.`,
    qs: [
      ['Which pet does Kate have?', ['A cat', 'A dog', 'A fish', 'A parrot'], 2, 'Кіт — Leo, папуга — Nick; собака вивчає німецьку, а Kate — іспанську → у Kate риба.'],
      ['Which language does Mia study?', ['French', 'German', 'Italian', 'Spanish'], 1, 'У Mia собака → німецька.'],
      ['Which statement could be true?', ['Leo studies Italian.', 'Nick studies German.', 'Mia has a fish.', 'Kate has a dog.'], 0, 'Leo і Nick ділять французьку та італійську в будь-якому порядку.'],
      ['If Nick studies French, which language does Leo study?', ['French', 'German', 'Italian', 'Spanish'], 2, 'Лишається італійська.'],
      ['Which additional fact would make the whole solution certain?', ['The student with the cat studies French.', 'Kate has a fish.', 'Mia studies German.', 'Nick does not study Spanish.'], 0, 'Інші факти вже випливають з умов. A визначає Leo = французька, Nick = італійська.'],
    ] },
]

const SET_COMPARE_STEM = (cond: string, a: string, b: string) => `${cond ? `${cond}\n` : 'Compare the two values.\n'}Left: ${a}\nRight: ${b}`

export const GAP_ITEMS_2: McqItem[] = [
  ...ANALOGIES.map(([pair, options, answer, explain], i): McqItem => ({
    id: `gap-an-${pad(i + 1)}`, type: 'gap_analogies', week: 2,
    stem: `Choose the pair of words that best fills the gaps (in the given order), so that the relationship on the right of “=” is most like the one on the left:\n${pair}`, options, answer: answer as McqItem['answer'], explain,
  })),
  ...SYN_ANT.map(([sentence, syn, synA, ant, antA, explain], i): McqItem => ({
    id: `gap-sa-${pad(i + 1)}`, type: 'gap_syn_ant', week: 2,
    stem: sentence, options: syn, answer: synA as McqItem['answer'], explain,
    pair: { options: ant, answer: antA as McqItem['answer'] },
  })),
  ...ODD_EXTRA.map(([title, parts, answer, explain], i): McqItem => ({
    id: `gap-op-${pad(i + 9)}`, type: 'gap_odd_part', week: 1,
    stem: 'Which part of the text does NOT fit the meaning of the rest?', passage: { title, parts },
    options: ['A', 'B', 'C', 'D'], answer: answer as McqItem['answer'], explain,
  })),
  ...SHORT.map(([text, q, options, answer, explain], i): McqItem => ({
    id: `gap-st-${pad(i + 1)}`, type: 'gap_short_texts', week: 3,
    stem: q, options, answer: answer as McqItem['answer'], explain, passage: { text },
  })),
  ...LONG_QS.map(([q, options, answer, explain], i): McqItem => ({
    id: `gap-lt-01-${i + 1}`, type: 'gap_long_text', week: 5, set: 'gap-lt-01',
    stem: q, options, answer: answer as McqItem['answer'], explain, passage: LONG_TEXT,
  })),
  ...CHARTS.flatMap((c, ci) => c.qs.map(([q, options, answer, explain], qi): McqItem => ({
    id: `gap-gr-${pad(ci + 1)}-${qi + 1}`, type: 'gap_graphs', week: 5, set: `gap-gr-${pad(ci + 1)}`,
    stem: q, options, answer: answer as McqItem['answer'], explain, chart: c.chart,
  }))),
  ...COMPARE.map(([cond, a, b, answer, explain], i): McqItem => ({
    id: `gap-cv-${pad(i + 1)}`, type: 'gap_compare', week: 3,
    stem: SET_COMPARE_STEM(cond, a, b), options: COMPARE_OPTIONS, answer: answer as McqItem['answer'], explain,
  })),
  ...SUFFICIENCY.map(([q, s1, s2, answer, explain], i): McqItem => ({
    id: `gap-su-${pad(i + 1)}`, type: 'gap_sufficiency', week: 4,
    stem: `Is the information sufficient to answer the question?\n${q}\n(1) ${s1}\n(2) ${s2}`, options: SUFFICIENCY_OPTIONS, answer: answer as McqItem['answer'], explain,
  })),
  ...MATHS.map(([q, options, answer, explain], i): McqItem => ({
    id: `gap-ma-${pad(i + 1)}`, type: 'gap_maths', week: 6, stem: q, options, answer: answer as McqItem['answer'], explain,
  })),
  ...WORD.map(([q, options, answer, explain], i): McqItem => ({
    id: `gap-wp-${pad(i + 1)}`, type: 'gap_word_problems', week: 6, stem: q, options, answer: answer as McqItem['answer'], explain,
  })),
  ...LOGIC.flatMap((p, pi) => p.qs.map(([q, options, answer, explain], qi): McqItem => ({
    id: `gap-lg-${pad(pi + 1)}-${qi + 1}`, type: 'gap_logic', week: 7, set: `gap-lg-${pad(pi + 1)}`,
    stem: q, options, answer: answer as McqItem['answer'], explain, passage: { title: p.title, text: p.text }, grid: p.grid,
  }))),
]
