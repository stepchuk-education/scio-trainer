import type { McqItem } from '../lib/items'

/* Reading 2 (Q24–27) in the real SCIO format: a short expository paragraph and
   “Which of the following statements can be inferred from the text with certainty?”.
   About half use statements 1)–3) with combinations (“none”, “only 2”, “1 and 3”…), as in the test.
   All texts are original. `t` — the trap of every option (content/traps.ts codes), “-” = the key.
   Options keep their order (no shuffle): combinations must stay in the test's order. */

export const CERTAIN = 'Which of the following statements can be inferred from the text with certainty?'
type O = [string, string, string, string]
export interface ShortSc { id: string; week: number; title: string; text: string; stem: string; options: O; answer: 0 | 1 | 2 | 3; explain: string; t: string }

const S = (...lines: string[]) => [CERTAIN, ...lines].join('\n')

export const SHORT_SC: ShortSc[] = [
  { id: 'sc-01', week: 1, title: 'The waggle dance', t: 'ex - ht op',
    text: 'Honeybees tell each other where to find food by performing a so-called waggle dance. The angle of the dance shows the direction of the food in relation to the sun, while the length of the dance indicates how far away it is. Interestingly, bees from different regions seem to use slightly different “dialects” of the dance, adjusted to the typical distances to flowers in their environment.',
    stem: CERTAIN, options: ['Most bees can find food only with the help of the dance.', 'The waggle dance carries information about both direction and distance.', 'Bees adapt their dances to local distances, which they learn from older bees.', 'The longer the dance, the closer the food is.'], answer: 1,
    explain: '«angle… direction» + «length… how far» = direction and distance. A — «only» в тексті немає; C — друга половина (вчаться від старших) не сказана; D — навпаки: довжина показує відстань, а не «ближче».' },
  { id: 'sc-02', week: 1, title: 'Medieval books', t: 'op ht - op',
    text: 'In medieval Europe, books were copied by hand, mostly in monasteries. Because a single book could take months to produce, libraries were small, and valuable volumes were often chained to the shelves. The arrival of the printing press in the fifteenth century made books far cheaper, although handwritten manuscripts continued to be produced for decades afterwards.',
    stem: S('1) After the printing press appeared, manuscripts were no longer produced.', '2) Some books in medieval libraries were attached to the shelves.', '3) Printing made books less expensive.'),
    options: ['only 1', 'only 2', '2 and 3', 'all three'], answer: 2,
    explain: '2 — «chained to the shelves» = attached. 3 — «far cheaper» = less expensive. 1 — навпаки: рукописи писали ще десятиліттями.' },
  { id: 'sc-03', week: 2, title: 'Urban heat islands', t: 'wd:num ex - nm:scope',
    text: 'Cities are usually warmer than the surrounding countryside, a phenomenon known as the urban heat island. Dark surfaces such as asphalt absorb sunlight during the day and release the heat at night, which is why the difference in temperature is often greatest after sunset. Planting trees and painting roofs in light colours are among the measures that can reduce the effect.',
    stem: CERTAIN, options: ['The difference in temperature between cities and the countryside is largest at midday.', 'Painting roofs in light colours is the most effective way to cool a city.', 'Asphalt contributes to higher night-time temperatures in cities.', 'The urban heat island effect occurs only in very large cities.'], answer: 2,
    explain: 'Асфальт віддає тепло вночі → вищі нічні температури. A — не той час (after sunset); B — «among the measures» ≠ «the most effective»; D — про розмір міста в тексті нічого.' },
  { id: 'sc-04', week: 2, title: 'Words for colours', t: '- op wd op',
    text: 'Some languages have only two or three basic words for colours, while others, such as Russian, have separate basic terms for light blue and dark blue. Experiments suggest that Russian speakers may be slightly faster at telling these two shades apart than English speakers. Researchers stress, however, that speakers of all languages can see the same colours; the difference lies in how quickly they put them into categories.',
    stem: S('1) Speakers of languages with fewer colour words cannot see some colours.', '2) Russian speakers are better at art than English speakers.', '3) English has a separate basic word for dark blue.'),
    options: ['none', 'only 1', 'only 3', '1 and 2'], answer: 0,
    explain: '1 — навпаки: «all languages can see the same colours». 2 — про мистецтво нічого. 3 — окремі слова для синього має саме російська, не англійська. Тож — none.' },
  { id: 'sc-05', week: 3, title: 'Antibiotics and colds', t: 'op ex nm -',
    text: 'Antibiotics are effective against bacteria but have no effect on viruses, which cause most colds and flu. Nevertheless, many patients ask their doctors for antibiotics when they have a cold. Overusing these drugs helps bacteria to develop resistance, which means that infections that were once easy to treat may become dangerous again.',
    stem: CERTAIN, options: ['Antibiotics can help patients recover from the flu faster.', 'Resistance to antibiotics develops only in patients who take them for colds.', 'Doctors usually prescribe antibiotics when patients ask for them.', 'The overuse of antibiotics can make some infections harder to treat.'], answer: 3,
    explain: '«may become dangerous again» = harder to treat (і «can» зберігає обережність). A — навпаки (на віруси не діють); B — «only» занадто сильно; C — чи виписують лікарі, не сказано.' },
  { id: 'sc-06', week: 3, title: 'Roman roads', t: 'ht - wd wd',
    text: 'The Romans built more than 80,000 kilometres of paved roads across their empire. The roads were designed primarily for the army, allowing soldiers to move quickly between provinces, but they were soon used by merchants and travellers as well. Many modern European roads still follow the routes that the Romans laid out.',
    stem: S('1) The Roman road network was originally built for military purposes.', '2) Merchants were the first to use the Roman roads.', '3) Some present-day roads in Europe follow Roman routes.'),
    options: ['only 1', '1 and 3', '2 and 3', 'all three'], answer: 1,
    explain: '1 — «designed primarily for the army». 3 — «many modern roads still follow». 2 — не та деталь: торговці прийшли «soon… as well», першими була армія.' },
  { id: 'sc-07', week: 4, title: 'The story of coffee', t: 'wd ec - wd',
    text: 'Coffee is believed to have been first drunk in Yemen in the fifteenth century, where Sufi monks used it to stay awake during night-time prayers. From there it spread to Cairo and Istanbul, and by the seventeenth century coffee houses had opened in several European cities. In London, they became known as “penny universities”, because for the price of a cup one could listen to lively debates.',
    stem: CERTAIN, options: ['Coffee was first grown in Europe in the seventeenth century.', 'Coffee houses in London offered free university lectures.', 'Coffee may have been drunk by monks before it became popular in Europe.', 'Sufi monks drank coffee because they liked its taste.'], answer: 2,
    explain: '«is believed» → «may have been»: обережність збережено. A — у XVII ст. відкрились кав’ярні, не вирощування; B — «penny universities» — відлуння слова, а не лекції; D — причина інша (stay awake).' },
  { id: 'sc-08', week: 5, title: 'Shrinking glaciers', t: 'ht ex - ex',
    text: 'Glaciers store about 70 per cent of the world’s fresh water. As global temperatures rise, many glaciers are shrinking, and in some mountain regions this has temporarily increased the amount of water in rivers. Scientists warn, however, that once the glaciers have largely disappeared, these rivers may carry much less water than before, particularly in late summer.',
    stem: S('1) Melting glaciers have increased the flow of some rivers for a time.', '2) Most of the world’s fresh water is stored in glaciers.', '3) Rivers fed by glaciers will certainly dry up completely.'),
    options: ['only 1', 'only 3', '1 and 2', 'all three'], answer: 2,
    explain: '1 — «temporarily increased». 2 — 70 % = most. 3 — «may carry much less» ≠ «will certainly dry up completely».' },
  { id: 'sc-09', week: 6, title: 'A tax on sugar', t: '- ex ce nm',
    text: 'In 2018, the United Kingdom introduced a tax on soft drinks with a high sugar content. Instead of simply passing the cost on to customers, many manufacturers reduced the amount of sugar in their drinks to avoid paying the tax. Within two years, the average sugar content of soft drinks sold in the country had fallen significantly.',
    stem: CERTAIN, options: ['The tax led some manufacturers to change the recipes of their drinks.', 'After 2018, customers paid much more for all soft drinks.', 'Sugar content fell because customers stopped buying sweet drinks.', 'The tax was introduced to raise money for hospitals.'], answer: 0,
    explain: '«reduced the amount of sugar» = changed the recipes. B — «all», «much more» — занадто; C — причину підмінили: цукру менше, бо виробники змінили напої; D — мети податку текст не називає.' },
  { id: 'sc-10', week: 6, title: 'The octopus mind', t: 'ht - op op',
    text: 'Octopuses have about 500 million neurons, and two thirds of them are located in their arms rather than in their central brain. This allows each arm to react to touch and taste without waiting for instructions from the brain. Octopuses have been seen opening jars and escaping from tanks, although scientists still debate how such behaviour should be interpreted.',
    stem: S('1) Most of an octopus’s neurons are found outside its central brain.', '2) Scientists agree that octopuses plan their escapes.', '3) An octopus’s arm can respond to touch without the brain’s instructions.'),
    options: ['only 1', '1 and 3', '2 and 3', 'all three'], answer: 1,
    explain: '1 — дві третини = most. 3 — «without waiting for instructions». 2 — навпаки: «still debate».' },
  { id: 'sc-11', week: 7, title: 'Volcanic soil', t: 'ex nm nm -',
    text: 'Soils formed from volcanic ash are often very fertile, which is one reason why people have long farmed the slopes of active volcanoes despite the danger. In some regions, farmers produce several harvests a year on such land. Volcanic eruptions can, however, destroy crops and villages within hours.',
    stem: CERTAIN, options: ['All volcanic soils are fertile.', 'Farmers on volcanic slopes earn more than other farmers.', 'Volcanic eruptions are becoming more frequent.', 'None of the other statements can be inferred from the text.'], answer: 3,
    explain: 'A — «often» ≠ «all»; B і C — логічно, але в тексті цього немає. Тож D — справжній варіант «нічого не випливає».' },
  { id: 'sc-12', week: 7, title: 'Chess and computers', t: 'ht - ex op',
    text: 'In 1997, the computer Deep Blue defeated the world chess champion Garry Kasparov in a six-game match. Today, even free chess programs on a smartphone can beat the strongest human players. Rather than ending interest in the game, computers have changed how professionals prepare: players now use them to analyse positions and test new ideas.',
    stem: S('1) Deep Blue won every game of the 1997 match.', '2) Professional players use computers as a training tool.', '3) Interest in chess has fallen since computers began to win.'),
    options: ['none', 'only 2', '1 and 2', '2 and 3'], answer: 1,
    explain: '2 — «use them to analyse positions and test new ideas». 1 — виграв матч, а не кожну партію; 3 — навпаки: «rather than ending interest».' },
  { id: 'sc-13', week: 8, title: 'Baltic shipwrecks', t: '- ex ex nm',
    text: 'The Baltic Sea contains thousands of well-preserved shipwrecks. Its water is cold, has a low salt content and lacks the shipworm, a creature that destroys wooden hulls in saltier seas. As a result, wooden ships that sank centuries ago in the Baltic are often found in remarkably good condition.',
    stem: CERTAIN, options: ['In saltier seas, wooden wrecks are more likely to be damaged by the shipworm.', 'The shipworm cannot survive in water with any salt in it.', 'The Baltic is colder than any other sea.', 'Most Baltic shipwrecks were made of metal.'], answer: 0,
    explain: '«destroys wooden hulls in saltier seas» → у солоніших морях ризик більший. B і C — занадто сильно (any, than any other); D — в тексті про дерев’яні кораблі.' },
]

export const SHORT_MK1: ShortSc[] = [
  { id: 'mk1-sc-1', week: 2, title: 'Tea in Britain', t: 'ex - wd nm',
    text: 'Tea reached Britain in the seventeenth century, but for a long time it was an expensive luxury. High taxes made it so costly that large amounts were smuggled into the country. When the government cut the tax sharply in 1784, smuggling became unprofitable, and tea soon became an everyday drink for ordinary people.',
    stem: CERTAIN, options: ['Smuggling of tea stopped completely after 1784.', 'Lower taxes helped tea become popular among ordinary people.', 'Tea was first brought to Britain by smugglers.', 'Ordinary people preferred smuggled tea because it tasted better.'], answer: 1,
    explain: 'Податок знизили → контрабанда невигідна → чай став щоденним напоєм. A — «completely» занадто; C — контрабанда почалась через податки, а не першою; D — про смак нічого.' },
  { id: 'mk1-sc-2', week: 2, title: 'Night shifts', t: 'ht - ex ex',
    text: 'People who regularly work at night are more likely to suffer from sleep problems and digestive disorders. Researchers believe that this is mainly because night work disrupts the body’s internal clock, which regulates sleep and appetite. Some studies suggest that the effects can be reduced if workers keep the same schedule on their days off.',
    stem: S('1) Night work can disturb the body’s internal clock.', '2) Keeping the same schedule on days off prevents all health problems of night workers.', '3) Digestive disorders are more common among night workers.'),
    options: ['only 1', '1 and 3', '2 and 3', 'all three'], answer: 1,
    explain: '1 — «disrupts the body’s internal clock». 3 — «more likely to suffer». 2 — «can be reduced» ≠ «prevents all».' },
  { id: 'mk1-sc-3', week: 2, title: 'Microplastics', t: 'ex - op ce',
    text: 'Most plastic in the oceans does not float as large objects but breaks down into tiny particles known as microplastics. These particles have been found in deep-sea sediments, in Arctic ice and in the bodies of fish. Scientists do not yet fully understand how microplastics affect human health.',
    stem: CERTAIN, options: ['Microplastics have been shown to cause serious illness in humans.', 'Microplastics have been found in polar regions.', 'Large floating objects are the main form of plastic in the oceans.', 'Fish are the main source of microplastics in the sea.'], answer: 1,
    explain: '«Arctic ice» → polar regions (близнюк). A — «do not yet fully understand», тож «shown to cause» — занадто; C — навпаки; D — риба містить частинки, а не є їхнім джерелом.' },
  { id: 'mk1-sc-4', week: 2, title: 'Left-handedness', t: '- ex wd op',
    text: 'About ten per cent of people are left-handed, a proportion that appears to have changed little over thousands of years. Studies of twins show that genes play a role, but they cannot fully explain which hand a person prefers. In the past, many left-handed children in Europe were forced to write with their right hand.',
    stem: S('1) The percentage of left-handed people has risen sharply in recent centuries.', '2) Which hand a person prefers is determined entirely by genes.', '3) Today, left-handed children in Europe are forced to write with their right hand.'),
    options: ['none', 'only 2', 'only 3', '1 and 3'], answer: 0,
    explain: '1 — навпаки: «changed little». 2 — «cannot fully explain» ≠ «entirely». 3 — це було «in the past», не сьогодні. Тож — none.' },
]

export const SHORT_MK2: ShortSc[] = [
  { id: 'mk2-sc-1', week: 7, title: 'Daylight saving time', t: '- ex wd op',
    text: 'Daylight saving time was introduced in many countries during the First World War with the aim of saving fuel. Today, the energy savings are thought to be very small, and some studies link the change of the clocks in spring to a short-term increase in traffic accidents. Several governments are now discussing whether to abolish the practice.',
    stem: CERTAIN, options: ['Daylight saving time was first introduced to save fuel.', 'Changing the clocks causes most traffic accidents in spring.', 'Several countries have already abolished daylight saving time.', 'Daylight saving time now saves large amounts of energy.'], answer: 0,
    explain: '«with the aim of saving fuel». B — «link to a short-term increase» ≠ «causes most»; C — уряди лише обговорюють; D — навпаки: «very small».' },
  { id: 'mk2-sc-2', week: 7, title: 'The Mediterranean diet', t: 'ht ex - ex',
    text: 'The Mediterranean diet is rich in vegetables, olive oil, fish and whole grains. Numerous studies have associated it with a lower risk of heart disease. It is difficult, however, to separate the effect of the diet from other factors, such as the more active lifestyle that many people in the region traditionally had.',
    stem: S('1) A lower risk of heart disease has been found among people who follow the Mediterranean diet.', '2) The diet is the only reason for the lower rates of heart disease in the region.', '3) Lifestyle may also play a part in the health benefits observed.'),
    options: ['only 1', 'only 2', '1 and 3', 'all three'], answer: 2,
    explain: '1 — «associated it with a lower risk». 3 — «difficult to separate… from other factors». 2 — «the only reason» — занадто сильно.' },
  { id: 'mk2-sc-3', week: 7, title: 'The northern lights', t: 'ex - wd nm',
    text: 'The northern lights appear when charged particles from the Sun collide with gases in the Earth’s upper atmosphere. They are most often seen in a band around the magnetic poles, but during strong solar storms they can be visible much further south. The colour of the light depends on which gas is involved and at what altitude the collisions happen.',
    stem: CERTAIN, options: ['The northern lights can be seen only near the magnetic poles.', 'Strong solar storms can make the northern lights visible further south.', 'The colour of the northern lights depends on the time of year.', 'The northern lights are caused by light reflected from the Moon.'], answer: 1,
    explain: '«during strong solar storms… much further south». A — «only» суперечить тексту; C — колір залежить від газу й висоти, не від пори року; D — у тексті причина інша.' },
  { id: 'mk2-sc-4', week: 7, title: 'Raising the minimum wage', t: '- ex op ex',
    text: 'When a city in the United States raised its minimum wage by 30 per cent, economists studied the effects closely. Employment in restaurants fell slightly, but the total income of low-paid workers increased, because those who kept their jobs earned more. The researchers cautioned that the results might be different in a city with a weaker economy.',
    stem: S('1) After the increase, some restaurant jobs were lost.', '2) Raising the minimum wage will have the same effect in every city.', '3) The total earnings of low-paid workers went down.'),
    options: ['only 1', '1 and 2', '2 and 3', 'all three'], answer: 0,
    explain: '1 — «employment in restaurants fell slightly». 2 — дослідники якраз застерігають, що може бути інакше. 3 — навпаки: «increased».' },
]

export const toItem = (x: ShortSc, sealed = false): McqItem => ({
  id: x.id, type: 'en_short_texts', week: x.week, stem: x.stem, options: x.options, answer: x.answer, explain: x.explain,
  passage: { title: x.title, text: x.text }, traps: x.t.split(' ').map((c) => (c === '-' ? null : c)), ...(sealed ? { sealed: true } : {}),
})
