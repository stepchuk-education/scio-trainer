import type { McqItem } from '../lib/items'

/**
 * English Q28–43 (gap text) and Q44–52 (sentence gap). All texts and sentences are original.
 * Gap texts: each text = one “set”; every gap is one item that shares the passage.
 */
type Gap = [[string, string, string, string], 0 | 1 | 2 | 3, string]
interface GapText { week: number; title: string; text: string; gaps: Gap[] }

const GAP_TEXTS: GapText[] = [
  // ───── Week 1 · tenses, time words ─────
  { week: 1, title: 'City bikes', text:
`Ten years ago, very few people in our city (1) ___ to work by bike. The streets were busy and dangerous, and cycling seemed like a hobby for a brave minority. Since then, however, the situation (2) ___ dramatically. The city council (3) ___ more than 200 kilometres of cycle lanes, and the number of cyclists has tripled. Today, around 15% of commuters (4) ___ their bikes every day.
The change did not happen overnight. In the first year, many drivers complained, and local newspapers were full of angry letters. The council has (5) ___ admitted that it made mistakes at the beginning. But the results speak for themselves: air quality has improved, and traffic jams are shorter than they were (6) ___ 2015. A recent survey shows that most residents now (7) ___ the scheme. The city has not finished (8) ___, though — another 50 kilometres of lanes are planned for next year.`,
  gaps: [
    [['cycled', 'have cycled', 'are cycling', 'cycle'], 0, '«Ten years ago» → past simple.'],
    [['changed', 'has changed', 'is changing', 'changes'], 1, '«Since then» → present perfect.'],
    [['builds', 'is building', 'has built', 'had built'], 2, 'Результат до зараз (кількість кілометрів) → present perfect.'],
    [['ride', 'are riding', 'rode', 'have ridden'], 0, '«every day» — звичка → present simple.'],
    [['yet', 'since', 'already', 'ago'], 2, 'has already admitted — already між has і V3.'],
    [['for', 'in', 'since', 'ago'], 1, 'in 2015 — порівняння з конкретним роком.'],
    [['support', 'supports', 'have been supported', 'are supported'], 0, 'most residents (множина) + now → present simple: support.'],
    [['already', 'still', 'yet', 'since'], 2, 'has not finished … yet — yet у запереченні.'],
  ] },
  { week: 1, title: 'A sleep experiment', text:
`For decades, scientists have (1) ___ that teenagers need more sleep than adults. But what happens when schools actually change their timetables? In 2016, a group of schools in Seattle decided to find (2) ___. They moved the start of the school day from 7.50 to 8.45 and studied the students' sleep for several months.
The results were clear. After the change, students (3) ___ about 34 minutes more sleep per night on average. Their attendance improved, and their grades (4) ___ by almost five per cent. Interestingly, the students did not simply go to bed later; they (5) ___ up later, which matched their natural body clock.
Since the study was published, more and more schools around the world (6) ___ later start times. Critics point out that later starts can cause problems for parents and bus companies, and the debate (7) ___ over. But for many researchers, the (8) ___ is simple: let teenagers sleep.`,
  gaps: [
    [['know', 'known', 'knew', 'knowing'], 1, 'have + V3: have known.'],
    [['out', 'up', 'off', 'over'], 0, 'find out — з’ясувати.'],
    [['get', 'got', 'have got', 'are getting'], 1, 'Результати дослідження в минулому → past simple.'],
    [['rose', 'raised', 'risen', 'rised'], 0, 'rise → rose (неперехідне: оцінки зросли). raise — підняти щось.'],
    [['woke', 'waked', 'wake', 'have woken'], 0, 'wake up → woke up (past simple, як інші дієслова в реченні).'],
    [['adopted', 'have adopted', 'adopt', 'had adopted'], 1, '«Since the study was published» → present perfect.'],
    [['has not been', 'is still not', 'are not', 'has not'], 1, 'the debate is still not over — дебати досі тривають.'],
    [['conclude', 'concluding', 'conclusion', 'conclusive'], 2, 'Після the + прикметника немає → іменник conclusion.'],
  ] },
  // ───── Week 2 · past perfect, PP continuous, time prepositions ─────
  { week: 2, title: 'The lost village', text:
`When the reservoir was drained in the summer of 2022, local people saw something they (1) ___ for thirty years: the ruins of the old village of Aceredo. The village (2) ___ flooded in 1992 to build a dam, and its residents had been moved to new homes nearby.
As the water level dropped, the roofs, walls and even a fountain appeared. Some former residents, who (3) ___ in the village as children, travelled back to walk its streets once more. "I hadn't seen my grandmother's house (4) ___ I was twelve," said one woman. "It was strange — everything was exactly where I remembered it."
The drought (5) ___ for months before the ruins appeared, and scientists warned that such events would become more common. (6) ___ the following winter, the rains returned and the village disappeared under the water again. By then, thousands of tourists (7) ___ it, and photographers had captured images that went around the world. For the former residents, the visit had been a rare chance to say goodbye — (8) ___ second time.`,
  gaps: [
    [['didn’t see', 'hadn’t seen', 'haven’t seen', 'weren’t seeing'], 1, 'Досвід до моменту в минулому (saw) → had not seen.'],
    [['has been', 'had been', 'was being', 'is'], 1, 'Подія раніше за 2022 + пасив → had been flooded.'],
    [['have lived', 'had lived', 'live', 'were lived'], 1, 'Раніше за поїздку → had lived.'],
    [['for', 'during', 'since', 'by'], 2, 'since + точка в минулому (since I was twelve).'],
    [['has lasted', 'had lasted', 'lasts', 'is lasting'], 1, 'Тривала до появи руїн (before the ruins appeared) → past perfect: had lasted.'],
    [['While', 'By', 'During', 'Until'], 2, 'During + іменник (the following winter).'],
    [['visited', 'have visited', 'had visited', 'were visiting'], 2, 'By then → past perfect.'],
    [['for the', 'for a', 'at the', 'in a'], 1, 'for a second time — вдруге.'],
  ] },
  { week: 2, title: 'The violin teacher', text:
`Maria Petrova (1) ___ the violin for more than forty years. She started (2) ___ the age of six, and by the time she was eighteen she had already performed with three national orchestras. Today, she spends most of her time teaching.
"I have been teaching in this school (3) ___ 1998," she says. "In that time, I (4) ___ hundreds of students. Some have become professional musicians; others play only for pleasure. Both are equally important to me."
Maria's students often say that she is strict but fair. "She notices everything," says Tom, aged fifteen, who (5) ___ lessons with her for three years. "If you haven't practised, she knows immediately."
Maria believes that the key to success is not talent but regular practice. "Ten minutes a day is better than two hours once a week," she explains. She asks her students to keep a diary in which they write down how long they have (6) ___ each day. "It helps them see their progress," she says, "and it reminds them that progress is (7) ___ slow." She has no plans to retire. "As long as my hands work, I'll keep teaching," she says, (8) ___.`,
  gaps: [
    [['plays', 'has been playing', 'is playing', 'had played'], 1, 'for more than forty years + досі → present perfect continuous.'],
    [['in', 'on', 'at', 'by'], 2, 'at the age of six.'],
    [['for', 'since', 'during', 'from'], 1, 'since 1998.'],
    [['have taught', 'have been teaching', 'taught', 'teach'], 0, 'Кількість (hundreds of students) → present perfect simple.'],
    [['takes', 'has been taking', 'took', 'is taken'], 1, 'for three years + досі → has been taking.'],
    [['practise', 'practised', 'practising', 'practice'], 1, 'have + V3: have practised (British spelling: practise — дієслово).'],
    [['usually', 'never', 'hardly', 'yet'], 0, 'Логіка: прогрес зазвичай повільний.'],
    [['smile', 'smiled', 'smiling', 'to smile'], 2, 'Дія одночасно з говорінням → -ing: she says, smiling.'],
  ] },
  // ───── Week 3 · future, passive ─────
  { week: 3, title: 'Cities of the future', text:
`By 2050, almost 70% of the world's population (1) ___ in cities, according to the United Nations. This growth will create enormous challenges. Millions of new homes (2) ___, and transport systems will need to carry far more passengers than they do today.
Some cities are already preparing. In Singapore, for example, new buildings (3) ___ with gardens on their roofs and walls, which help to cool the air. In Copenhagen, the city (4) ___ to become carbon neutral within the next few years.
Experts believe that the cities of the future (5) ___ very different from today's. Cars may be replaced by self-driving shuttles, and food (6) ___ in vertical farms inside skyscrapers. "In twenty years' time, we (7) ___ how we ever lived without these technologies," says urban planner Dr Lena Hoffmann.
Not everyone is so optimistic. Critics warn that new technologies (8) ___ the problem of inequality unless governments act now.`,
  gaps: [
    [['live', 'lives', 'will be living', 'has lived'], 2, 'By 2050 — процес у момент майбутнього → will be living.'],
    [['will be built', 'will build', 'are building', 'build'], 0, 'Будинки побудують (хтось) → пасив майбутнього: will be built.'],
    [['design', 'are designed', 'are designing', 'have designed'], 1, 'Будинки проєктують (з садами) → present passive: are designed.'],
    [['aims', 'is aimed', 'has aimed', 'aim'], 0, 'the city aims to… (present simple, загальна мета).'],
    [['are', 'will be', 'were', 'have been'], 1, 'Прогноз (experts believe) → will be.'],
    [['will grow', 'will be grown', 'grows', 'is growing'], 1, 'Їжу вирощуватимуть → пасив: (may) be grown, тут will be grown.'],
    [['will wonder', 'will have wondered', 'are wondering', 'wonder'], 0, 'In twenty years’ time we will wonder… — прогноз.'],
    [['will solve', 'won’t solve', 'are solved', 'solve'], 1, '«Not everyone is so optimistic… unless» → технології НЕ вирішать проблему.'],
  ] },
  { week: 3, title: 'The museum robbery', text:
`One of the most famous paintings in the country (1) ___ from the National Gallery last night. According to the police, the thieves entered the building through a window on the roof, which (2) ___ during recent repair work.
The painting, which (3) ___ at around three million euros, was taken from its frame in less than four minutes. The alarm was triggered, but by the time the guards reached the room, the thieves (4) ___.
The gallery (5) ___ closed until further notice while the investigation continues. A spokesperson said that security (6) ___ and that new cameras will be installed next month. "We are confident that the painting (7) ___ soon," she added.
Police are asking anyone who saw anything unusual near the gallery to contact them. A reward of 50,000 euros (8) ___ for information that leads to the recovery of the painting.`,
  gaps: [
    [['stole', 'was stolen', 'has stolen', 'is stealing'], 1, 'Картину вкрали (хтось) → пасив: was stolen.'],
    [['left open', 'had been left open', 'has left open', 'was leaving open'], 1, 'Раніше за крадіжку + пасив → had been left open.'],
    [['values', 'is valued', 'valued', 'has valued'], 1, 'Картину оцінюють → is valued.'],
    [['escaped', 'have escaped', 'had escaped', 'were escaping'], 2, 'by the time … reached → had escaped.'],
    [['will remain', 'remains being', 'is remained', 'will be remained'], 0, 'remain — неперехідне, пасиву немає → will remain.'],
    [['is reviewing', 'is being reviewed', 'reviews', 'has reviewed'], 1, 'Охорону переглядають зараз → is being reviewed.'],
    [['will find', 'will be found', 'finds', 'is finding'], 1, 'Картину знайдуть → will be found.'],
    [['has offered', 'is offering', 'has been offered', 'offers'], 2, 'Винагороду запропонували (хтось) → has been offered.'],
  ] },
  // ───── Week 4 · conditionals, modal perfects ─────
  { week: 4, title: 'A lucky escape', text:
`When Daniel set off to climb Mount Ben Nevis last March, the weather forecast was good. "If I (1) ___ the forecast again that morning, I would have stayed at home," he admits. By midday, thick fog had covered the mountain, and Daniel had lost the path.
"I should (2) ___ a map and compass, but I was relying on my phone," he says. When the battery died, he realised how serious the situation was. "I (3) ___ panicked, but I remembered my training: stay where you are and keep warm."
Rescuers found him six hours later. "He did exactly the right thing," said team leader Fiona Grant. "If he (4) ___ walking in the fog, he could easily have fallen. Many accidents (5) ___ avoided if people simply stopped and waited."
Daniel now gives talks to young climbers. "If you go into the mountains, always tell someone where you're going," he says. "And take a paper map. (6) ___ you know how to use it, technology can fail you." He is planning to climb Ben Nevis again next year — (7) ___ the weather is good. "This time I (8) ___ the forecast twice."`,
  gaps: [
    [['checked', 'had checked', 'have checked', 'would check'], 1, 'Third conditional: If + had V3, would have V3.'],
    [['take', 'have taken', 'took', 'be taking'], 1, 'Докір собі: should have + V3.'],
    [['could have', 'must have', 'should', 'can'], 0, 'Нереалізована можливість: could have panicked (міг запанікувати).'],
    [['continued', 'had continued', 'has continued', 'would continue'], 1, 'Третій тип: If he had continued…, he could have fallen.'],
    [['could be', 'could have been', 'can be', 'must have been'], 0, 'Загальне твердження + умова з stopped (2nd type): could be avoided if people stopped.'],
    [['If', 'Unless', 'Provided', 'As long as'], 1, 'Unless you know = якщо ти не вмієш.'],
    [['unless', 'provided', 'in case', 'otherwise'], 1, 'provided (that) = за умови, що.'],
    [['check', 'will check', 'would check', 'checked'], 1, 'Намір / обіцянка на майбутнє → will check.'],
  ] },
  // ───── Week 5 · gerund/infinitive, used to, have sth done ─────
  { week: 5, title: 'Learning to drive at sixty', text:
`Most people learn to drive in their late teens, but Halyna Koval decided (1) ___ lessons at the age of sixty-two. "My husband always (2) ___ drive us everywhere," she explains. "When he got ill, I had no choice."
At first, she found it hard (3) ___ used to the traffic. "I wasn't used to (4) ___ so many things at once — the mirrors, the pedals, the other cars. I nearly gave up after the first week." But her instructor insisted (5) ___ that she continue. "He said I was a natural," she laughs. "I'm not sure he meant it."
After four months, Halyna passed her test at the first attempt. She has since had her car (6) ___ with special mirrors to help with parking, and she drives to the city every week. "I regret not (7) ___ it earlier," she says. "I spent so many years waiting for other people. Now I can go wherever I want."
Her advice to other older learners? "Stop (8) ___ about your age. It's never too late."`,
  gaps: [
    [['taking', 'to take', 'take', 'took'], 1, 'decide + to-inf.'],
    [['used to', 'was used to', 'got used to', 'use to'], 0, 'used to + V — звичка в минулому (чоловік завжди возив).'],
    [['getting', 'to get', 'get', 'got'], 1, 'find it hard + to-inf.'],
    [['control', 'controlling', 'to control', 'controlled'], 1, 'be used to + -ing.'],
    [['in', 'on', 'for', 'at'], 1, 'insist ON.'],
    [['fit', 'fitting', 'fitted', 'to fit'], 2, 'have sth done: had her car fitted.'],
    [['do', 'to do', 'doing', 'done'], 2, 'regret not doing — шкодую, що не зробила.'],
    [['to worry', 'worrying', 'worry', 'worried'], 1, 'stop + -ing = перестати.'],
  ] },
  // ───── Week 6 · dependent prepositions, linkers ─────
  { week: 6, title: 'Why we forget', text:
`Everyone forgets things, but some of us seem more prone (1) ___ forgetting than others. Scientists used to attribute memory loss (2) ___ age alone. Recent research, (3) ___, suggests that lifestyle plays a much bigger role than previously thought.
A study of 2,000 adults found a clear link between sleep and memory. Participants who slept fewer than six hours a night performed worse on memory tests, (4) ___ those who slept seven to eight hours scored highest. (5) ___ their age, people who exercised regularly also remembered more.
The researchers point out that memory consists (6) ___ several different systems. Short-term memory, which we rely (7) ___ to remember a phone number, is very sensitive to stress. Long-term memory is more stable, but it still depends on good sleep.
(8) ___ these findings, the researchers recommend simple changes: regular sleep, daily exercise and less multitasking.`,
  gaps: [
    [['of', 'to', 'for', 'with'], 1, 'prone TO.'],
    [['to', 'for', 'on', 'with'], 0, 'attribute sth TO sth.'],
    [['although', 'however', 'despite', 'whereas'], 1, ', however, — вставне слово з комами.'],
    [['whereas', 'despite', 'so that', 'because of'], 0, 'whereas — протиставлення двох груп.'],
    [['Although', 'Regardless of', 'Even though', 'Unless'], 1, 'Regardless of + іменник (their age) — незалежно від віку.'],
    [['in', 'from', 'of', 'with'], 2, 'consist OF.'],
    [['in', 'on', 'to', 'at'], 1, 'rely ON.'],
    [['Due to', 'In line with', 'Despite', 'Whereas'], 1, 'In line with these findings — відповідно до результатів.'],
  ] },
  { week: 6, title: 'The four-day week', text:
`Last year, sixty-one companies in the UK took part (1) ___ a six-month trial of a four-day working week. Employees worked 80% of their usual hours for 100% of their pay, (2) ___ they promised to keep productivity at the same level.
The results surprised many observers. (3) ___ working fewer hours, most companies reported no fall in productivity. In fact, some saw an increase (4) ___ revenue. Staff reported lower levels of stress, and the number of sick days fell (5) ___ two-thirds.
(6) ___ the trial ended, 56 of the 61 companies decided to continue with the four-day week. "Our staff are happier and more focused," said one manager. "They come back on Monday full of energy."
Not all sectors can adopt the model easily, (7) ___. Hospitals and schools, for example, need staff to be available every day. Critics also question whether the results apply (8) ___ larger companies.`,
  gaps: [
    [['on', 'at', 'in', 'to'], 2, 'take part IN.'],
    [['provided that', 'in return for', 'in exchange', 'whereas'], 0, 'provided that + речення = за умови, що. (in return for потребує іменника.)'],
    [['Although', 'Despite', 'However', 'In spite'], 1, 'Despite + -ing (working).'],
    [['of', 'in', 'on', 'at'], 1, 'an increase IN revenue.'],
    [['in', 'by', 'of', 'to'], 1, 'fell BY two-thirds — на скільки.'],
    [['When', 'During', 'While', 'Despite'], 0, 'When the trial ended — коли (речення після сполучника).'],
    [['although', 'however', 'despite', 'whereas'], 1, 'however у кінці речення після коми.'],
    [['for', 'to', 'with', 'on'], 1, 'apply TO.'],
  ] },
  { week: 6, title: 'Street food', text:
`Street food is booming in cities across Europe. Thanks (1) ___ social media, small food stalls can now attract thousands of customers without spending money on advertising. Many young chefs prefer stalls to restaurants (2) ___ the costs are much lower.
However, the success of street food has led to new problems. Local residents often complain (3) ___ noise and litter, and some restaurants claim that stalls compete unfairly. In response, several cities have introduced new rules. In Prague, for example, stalls must now operate in accordance (4) ___ strict hygiene standards, (5) ___ in Berlin they need a special licence.
Supporters argue that street food brings life to public spaces. (6) ___ a restaurant meal, a dish from a stall is usually cheap, (7) ___ makes it popular with students. Critics, on the other hand, say that the quality varies greatly. As (8) ___ the future, most experts agree that street food is here to stay.`,
  gaps: [
    [['for', 'to', 'of', 'with'], 1, 'thanks TO — завдяки.'],
    [['because', 'because of', 'due to', 'despite'], 0, 'because + речення (the costs are lower).'],
    [['for', 'on', 'about', 'in'], 2, 'complain ABOUT.'],
    [['to', 'with', 'for', 'of'], 1, 'in accordance WITH.'],
    [['whereas', 'despite', 'however', 'so that'], 0, 'whereas — протиставлення двох міст.'],
    [['Compared with', 'Despite', 'Thanks to', 'Instead'], 0, 'Compared with a restaurant meal — порівняно з…'],
    [['that', 'what', 'which', 'it'], 2, ', which — коментар до попередньої ідеї.'],
    [['to', 'for', 'of', 'about'], 0, 'As TO — щодо.'],
  ] },
  // ───── Week 7 · relatives, quantifiers, comparisons ─────
  { week: 7, title: 'The library of Alexandria', text:
`The Library of Alexandria, (1) ___ was founded in Egypt around 300 BC, was one of the largest libraries of the ancient world. Scholars from many countries came to study there, and (2) ___ of them stayed for years.
The library is said to have contained hundreds of thousands of scrolls — far (3) ___ than any other collection of its time. Ships (4) ___ arrived in the port of Alexandria were searched for books, which were copied and added to the collection.
The library was not destroyed in a single fire, as many people believe. Instead, it declined slowly over several centuries, as funding fell and (5) ___ scholars were willing to work there. By the 4th century AD, (6) ___ was left of the original collection.
Today, a new library, the Bibliotheca Alexandrina, stands near the place (7) ___ the ancient library once stood. It is (8) ___ a modern research centre as a monument to the past.`,
  gaps: [
    [['that', 'which', 'what', 'where'], 1, 'Non-defining (комами) → which, не that.'],
    [['much', 'many', 'little', 'every'], 1, 'many of them — злічувані.'],
    [['many', 'much', 'more', 'most'], 2, 'far more … than.'],
    [['who', 'whose', 'which', 'what'], 2, 'Ships which arrived — для предметів.'],
    [['less', 'fewer', 'little', 'few of'], 1, 'fewer + злічувані у множині (scholars).'],
    [['few', 'little', 'none', 'many'], 1, 'little was left — мало (незлічуване/загальне).'],
    [['which', 'that', 'where', 'whose'], 2, 'the place where.'],
    [['as much', 'so much', 'more', 'as many'], 0, 'as much a … as … — настільки ж…, наскільки.'],
  ] },
  { week: 7, title: 'Electric cars', text:
`Electric cars are becoming more and more popular. In Norway, (1) ___ new cars sold today are electric than petrol or diesel ones. In fact, last year almost nine out of ten new cars were electric — (2) ___ highest share in the world.
There are several reasons for this success. Electric cars are much (3) ___ to run than petrol cars, and in Norway they are exempt from many taxes. Charging stations are everywhere, so drivers (4) ___ worry about running out of power usually find that the problem disappears after a few weeks.
However, electric cars still face challenges in other countries. In many places there are (5) ___ charging stations, and the cars themselves remain (6) ___ more expensive to buy. (7) ___ of these problems is impossible to solve, experts say, but both require investment.
The (8) ___ electric cars there are on the roads, the cheaper they will become, as companies produce them in larger numbers.`,
  gaps: [
    [['much', 'more', 'most', 'many'], 1, 'more … than.'],
    [['a', 'the', 'more', 'a more'], 1, 'the highest — найвищий ступінь з артиклем the.'],
    [['cheap', 'cheaper', 'cheapest', 'more cheap'], 1, 'much cheaper … than.'],
    [['which', 'whose', 'who', 'what'], 2, 'drivers who worry.'],
    [['few', 'a few', 'little', 'a little'], 0, 'there are few — мало (негатив).'],
    [['very', 'far', 'so', 'too'], 1, 'far more expensive.'],
    [['Neither', 'None', 'Both', 'Either'], 0, 'Neither of these (two) problems — жодна з двох.'],
    [['much', 'more', 'most', 'many'], 1, 'The more …, the cheaper …'],
  ] },
  // ───── Week 8 · mixed ─────
  { week: 8, title: 'The bee crisis', text:
`Over the past twenty years, bee populations in Europe (1) ___ dramatically. Scientists attribute the decline (2) ___ several factors, including pesticides, disease and the loss of wild flowers.
The problem is serious (3) ___ bees pollinate around a third of the food we eat. If bees (4) ___, many fruits and vegetables would become rare and expensive.
In response, the European Union (5) ___ the use of certain pesticides in 2018. Many cities have also started planting flowers in parks and along roads. (6) ___ these efforts, the number of bees has continued to fall in some regions.
Experts say that everyone can help. Even a small garden or balcony can make a difference, (7) ___ it contains the right plants. "For years we used to (8) ___ bees for granted," says biologist Dr Anna Weber. "Now we know how fragile they are."`,
  gaps: [
    [['fell', 'have fallen', 'had fallen', 'are falling'], 1, 'Over the past twenty years → present perfect.'],
    [['on', 'for', 'to', 'with'], 2, 'attribute TO.'],
    [['because', 'because of', 'despite', 'so that'], 0, 'because + речення.'],
    [['disappear', 'disappeared', 'will disappear', 'had disappeared'], 1, 'Second conditional: If + past, would + V.'],
    [['banned', 'has banned', 'had banned', 'bans'], 0, 'in 2018 → past simple.'],
    [['Although', 'Despite', 'Because of', 'However'], 1, 'Despite + іменник (these efforts).'],
    [['unless', 'provided', 'whereas', 'despite'], 1, 'provided (that) = за умови, що.'],
    [['take', 'to take', 'taking', 'taken'], 0, 'used to + V: used to take sth for granted — сприймати як належне.'],
  ] },
  { week: 8, title: 'Space tourism', text:
`For most of history, space travel was something (1) ___ only highly trained astronauts could experience. That is now changing. In the past few years, private companies (2) ___ dozens of paying passengers into space.
The trips are short — often (3) ___ than fifteen minutes — but passengers experience weightlessness and see the curve of the Earth. Tickets are extremely expensive, (4) ___ means that space tourism is still only for the very rich.
Supporters argue that prices will fall as the technology improves, just as they did with air travel. "In twenty years, a trip to space (5) ___ as normal as a long-haul flight," predicts one company director.
Critics, (6) ___, point to the environmental cost. A single rocket launch produces (7) ___ carbon dioxide as a passenger produces in many years of normal life. If space tourism grows quickly, they warn, its impact on the climate could be serious — unless cleaner fuels (8) ___.`,
  gaps: [
    [['which', 'what', 'whose', 'where'], 0, 'something which / that only astronauts could experience.'],
    [['sent', 'have sent', 'had sent', 'send'], 1, 'In the past few years → present perfect.'],
    [['less', 'fewer', 'little', 'least'], 0, 'less than fifteen minutes (тривалість як одне ціле).'],
    [['that', 'what', 'which', 'it'], 2, ', which means — коментар до всього речення.'],
    [['is', 'will be', 'would be', 'was'], 1, 'Прогноз → will be.'],
    [['although', 'however', 'despite', 'whereas'], 1, ', however, — вставне слово.'],
    [['as many', 'as much', 'so much', 'more'], 1, 'carbon dioxide — незлічуване → as much … as.'],
    [['develop', 'are developed', 'will be developed', 'developed'], 1, 'unless + present (пасив): unless cleaner fuels are developed.'],
  ] },
]

// ───── Q44–52 · sentence gaps (incl. phrasal verbs and “closest in meaning”) ─────
type SG = [number, string, [string, string, string, string], 0 | 1 | 2 | 3, string]
const SENTENCE_GAPS: SG[] = [
  [1, 'I’ve known Anna ___ we were at primary school together.', ['for', 'since', 'during', 'ago'], 1, 'since + точка відліку (речення).'],
  [1, 'The meeting has been ___ until next Thursday.', ['put off', 'put out', 'put up', 'put on'], 0, 'put off = відкласти.'],
  [1, 'Which word is closest in meaning to **assess** in “The teacher will assess your progress”?', ['improve', 'evaluate', 'record', 'praise'], 1, 'assess = evaluate (оцінювати).'],
  [2, 'By the time I got to the party, most of the guests ___.', ['left', 'have left', 'had left', 'were leaving'], 2, 'By the time + past → past perfect.'],
  [2, 'The essay must be submitted ___ midnight on Friday.', ['until', 'by', 'during', 'since'], 1, 'Дедлайн → by.'],
  [2, 'It ___ out that the rumour was completely false.', ['turned', 'came', 'pointed', 'carried'], 0, 'it turned out that… = виявилося, що…'],
  [2, 'Which word is closest in meaning to **reluctantly** in “He reluctantly agreed to help”?', ['eagerly', 'unwillingly', 'quickly', 'politely'], 1, 'reluctantly = unwillingly (неохоче).'],
  [3, 'The new bridge ___ by the end of next year.', ['will complete', 'will have been completed', 'completes', 'is completing'], 1, 'By the end of next year + пасив → will have been completed.'],
  [3, 'All flights ___ due to the storm.', ['have cancelled', 'have been cancelled', 'are cancelling', 'cancelled'], 1, 'Рейси скасували → пасив.'],
  [3, 'Which word is closest in meaning to **cautious** in “Investors are cautious about the new market”?', ['careful', 'excited', 'hopeful', 'angry'], 0, 'cautious = careful.'],
  [3, 'Could you ___ my cat while I’m on holiday?', ['look after', 'look into', 'look up', 'look for'], 0, 'look after = доглядати.'],
  [4, 'If I ___ about the traffic, I would have left earlier.', ['knew', 'had known', 'have known', 'would know'], 1, 'Third conditional.'],
  [4, 'You ___ have bought milk — we already had two bottles.', ['mustn’t', 'needn’t', 'can’t', 'shouldn’t'], 1, 'needn’t have + V3 — було непотрібно.'],
  [4, 'He ___ the message — he hasn’t replied to anyone all day.', ['can’t have read', 'must have read', 'should read', 'needn’t read'], 0, 'Логічна неможливість → can’t have read.'],
  [4, 'Which word is closest in meaning to **alleviate** in “The medicine helps to alleviate the pain”?', ['cause', 'ease', 'notice', 'increase'], 1, 'alleviate = ease (полегшити).'],
  [5, 'I’m really looking forward to ___ you at the weekend.', ['see', 'seeing', 'saw', 'have seen'], 1, 'look forward to + -ing.'],
  [5, 'She finally got round to ___ her room after weeks of mess.', ['tidy', 'tidying', 'tidied', 'to tidy'], 1, 'get round to + -ing (нарешті взятися).'],
  [5, 'We need to have the heating ___ before winter.', ['repair', 'repaired', 'repairing', 'to repair'], 1, 'have sth done.'],
  [5, 'Which phrase is closest in meaning to **took apart** in “He took apart the old radio”?', ['repaired', 'dismantled', 'sold', 'tested'], 1, 'take apart = dismantle (розібрати).'],
  [5, 'I can’t ___ his rudeness any longer.', ['put up with', 'put up', 'put with', 'get on with'], 0, 'put up with = терпіти.'],
  [6, 'The rise in temperatures has been attributed ___ human activity.', ['for', 'to', 'on', 'with'], 1, 'attribute TO.'],
  [6, '___ the bad weather, the festival was a great success.', ['Although', 'Despite', 'However', 'Whereas'], 1, 'Despite + іменник.'],
  [6, 'There has been a dramatic increase ___ the number of online shoppers.', ['of', 'in', 'at', 'for'], 1, 'increase IN.'],
  [6, 'Which word is closest in meaning to **fluctuate** in “Prices fluctuate throughout the year”?', ['rise', 'vary', 'fall', 'stay'], 1, 'fluctuate = vary (коливатися).'],
  [6, 'She saved money every month ___ she could travel in the summer.', ['in order to', 'so that', 'because', 'due to'], 1, 'so that + речення.'],
  [7, 'The scientist ___ discovery changed medicine won the Nobel Prize.', ['who', 'whose', 'which', 'that'], 1, 'whose discovery.'],
  [7, 'Very ___ people know that the city was founded by the Romans.', ['little', 'few', 'a little', 'less'], 1, 'few + злічувані.'],
  [7, 'This year’s profits are twice as high ___ last year’s.', ['than', 'as', 'that', 'like'], 1, 'twice as high as.'],
  [7, 'We need to ___ a solution before the end of the week.', ['come up with', 'come across', 'come down with', 'come round'], 0, 'come up with = вигадати, запропонувати.'],
  [7, 'The police are ___ the cause of the fire.', ['looking after', 'looking into', 'looking up to', 'looking forward'], 1, 'look into = розслідувати.'],
  [7, 'Doctors have ___ the possibility of a serious illness.', ['ruled out', 'run out', 'carried out', 'brought about'], 0, 'rule out = виключити (можливість).'],
  [7, 'The new law ___ major changes in the education system.', ['brought about', 'put off', 'gave in', 'stood out'], 0, 'bring about = спричинити.'],
  [7, 'We’ve ___ milk — can you buy some on your way home?', ['run out of', 'run into', 'run over', 'run off'], 0, 'run out of = закінчитися (запас).'],
  [7, 'Her bright red coat made her ___ in the crowd.', ['stand out', 'stand up', 'stand by', 'stand for'], 0, 'stand out = вирізнятися.'],
  [7, 'Which word is closest in meaning to **plausible** in “Her explanation sounded plausible”?', ['believable', 'confusing', 'rude', 'boring'], 0, 'plausible = believable (правдоподібний).'],
  [7, 'Which word is closest in meaning to **obsolete** in “This technology is now obsolete”?', ['expensive', 'outdated', 'popular', 'dangerous'], 1, 'obsolete = outdated (застарілий).'],
  [8, 'Hardly ___ the house when it started to rain.', ['we had left', 'had we left', 'we left', 'did we leave'], 1, 'Hardly на початку → інверсія: had we left.'],
  [8, 'The ___ you start revising, the better your results will be.', ['early', 'earlier', 'earliest', 'more early'], 1, 'The earlier …, the better …'],
  [8, 'Which word is closest in meaning to **inadvertent** in “It was an inadvertent mistake”?', ['serious', 'unintentional', 'obvious', 'repeated'], 1, 'inadvertent = unintentional (ненавмисний).'],
  [8, 'Despite ___ the instructions carefully, he still made a mistake.', ['read', 'reading', 'to read', 'he read'], 1, 'Despite + -ing.'],
  [8, 'The project was abandoned because it ___ too much money.', ['entailed', 'endured', 'enhanced', 'eradicated'], 0, 'entail = тягти за собою (витрати).'],
  [8, 'If you hadn’t reminded me, I ___ about the meeting.', ['would forget', 'will forget', 'would have forgotten', 'forgot'], 2, 'Third conditional.'],
  [8, 'Which word is closest in meaning to **hinder** in “Bad weather hindered the rescue”?', ['helped', 'slowed down', 'started', 'reported'], 1, 'hinder = slow down / obstruct (заважати).'],
]

export const ENGLISH_GAP_ITEMS: McqItem[] = [
  ...GAP_TEXTS.flatMap((t, ti) => {
    const set = `gt-${String(ti + 1).padStart(2, '0')}`
    const passage = { title: t.title, text: t.text }
    return t.gaps.map(([options, answer, explain], gi): McqItem => ({
      id: `${set}-${gi + 1}`, type: 'en_gap_text', week: t.week, set, gap: gi + 1,
      stem: `Gap (${gi + 1})`, options, answer, explain, passage,
    }))
  }),
  ...SENTENCE_GAPS.map(([week, stem, options, answer, explain], i): McqItem => ({
    id: `sg-${String(i + 1).padStart(2, '0')}`, type: 'en_sentence_gap', week, stem, options, answer, explain,
  })),
]
