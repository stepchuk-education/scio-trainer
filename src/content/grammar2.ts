import type { GrammarTopic } from './grammar'
import type { McqItem } from '../lib/items'

/** Grammar topics for weeks 2–7. Original Scio-format items (4 options, one correct). */
type Q = [string, [string, string, string, string], 0 | 1 | 2 | 3, string]
const qs = (topic: string, week: number, rows: Q[]): McqItem[] =>
  rows.map(([stem, options, answer, explain], i) => ({
    id: `g-${topic}-${String(i + 1).padStart(2, '0')}`,
    type: 'grammar', topic, week, stem, options, answer, explain,
  }))

// ───────── Week 2 ─────────
const PAST_PERFECT: Q[] = [
  ['When we arrived at the cinema, the film ___.', ['already started', 'had already started', 'has already started', 'was already starting'], 1, 'Дія сталася ДО іншої дії в минулому (we arrived) → past perfect: had + V3.'],
  ['She was nervous because she ___ on a plane before.', ['never flew', 'has never flown', 'had never flown', 'was never flying'], 2, 'Досвід до певного моменту в минулому → had never + V3.'],
  ['The room was dirty — it ___ for weeks.', ['hadn’t been cleaned', 'didn’t clean', 'hasn’t been cleaned', 'wasn’t cleaning'], 0, 'Пасив у past perfect: had (not) been + V3. Кімнату не прибирали (її ніхто не прибирав) тижнями до того моменту.'],
  ['By the time the police arrived, the thieves ___.', ['escaped', 'have escaped', 'were escaping', 'had escaped'], 3, 'By the time + past simple → у головній частині past perfect.'],
  ['I recognised him immediately because I ___ his photo in the newspaper.', ['had seen', 'have seen', 'was seeing', 'see'], 0, 'Причина з більш раннього минулого → past perfect.'],
  ['After she ___ her homework, she went out with friends.', ['has finished', 'had finished', 'was finishing', 'finishes'], 1, 'After + past perfect: спершу закінчила, потім пішла.'],
  ['The streets were wet because it ___ all night.', ['rained', 'has rained', 'had been raining', 'is raining'], 2, 'Тривала дія до моменту в минулому з видимим результатом → past perfect continuous.'],
  ['It was the first time I ___ such a beautiful view.', ['ever saw', 'had ever seen', 'have ever seen', 'was ever seeing'], 1, 'It was the first time + past perfect (it is the first time + present perfect).'],
  ['When I got to the station, I realised I ___ my ticket at home.', ['left', 'had left', 'have left', 'was leaving'], 1, 'Залишила квиток ДО того, як зрозуміла → past perfect.'],
  ['The bridge ___ only two years earlier when it collapsed.', ['was built', 'has been built', 'had been built', 'built'], 2, 'Пасив + раніша дія: had been + V3.'],
  ['Hardly ___ home when the phone rang.', ['I had got', 'had I got', 'I got', 'did I get'], 1, 'Hardly / No sooner на початку речення → інверсія: had I got. Типова пастка Scio.'],
  ['They were tired because they ___ for hours.', ['are walking', 'have been walking', 'had been walking', 'were walked'], 2, 'Причина втоми — тривала дія до моменту в минулому → had been + -ing.'],
]

const PP_CONTINUOUS: Q[] = [
  ['I ___ for you for over an hour! Where have you been?', ['wait', 'have been waiting', 'am waiting', 'waited'], 1, 'Тривала дія від минулого до зараз + for an hour → present perfect continuous.'],
  ['She ___ three novels so far.', ['has been writing', 'has written', 'is writing', 'writes'], 1, 'Кількість завершених результатів (three novels, so far) → present perfect simple, не continuous.'],
  ['Your eyes are red. ___ crying?', ['Did you', 'Have you been', 'Are you', 'Had you'], 1, 'Видимий результат нещодавньої тривалої дії → present perfect continuous.'],
  ['How long ___ English?', ['have you been learning', 'are you learning', 'do you learn', 'did you learn'], 0, 'How long + дія, що триває досі → present perfect continuous.'],
  ['I ___ this book for weeks, but I still haven’t finished it.', ['read', 'have read', 'have been reading', 'am reading'], 2, 'Процес триває (ще не дочитала) → have been reading.'],
  ['I ___ him since we were at school.', ['have been knowing', 'have known', 'know', 'am knowing'], 1, 'know — дієслово стану, у continuous не вживається → have known.'],
  ['Prices ___ steadily for the past six months.', ['are rising', 'rose', 'have been rising', 'had risen'], 2, 'Тривалий процес до зараз (for the past six months) → present perfect continuous.'],
  ['We ___ the whole flat this morning, and now it looks perfect.', ['have been painting', 'have painted', 'paint', 'are painting'], 1, 'Акцент на завершеному результаті (now it looks perfect) → present perfect simple.'],
  ['He’s exhausted because he ___ in the garden all day.', ['worked', 'has been working', 'works', 'had worked'], 1, 'Наслідок тривалої дії, що щойно закінчилася → has been working.'],
  ['It ___ since early morning, so the roads are flooded.', ['rains', 'is raining', 'has been raining', 'rained'], 2, 'since + тривала дія до зараз → present perfect continuous.'],
  ['How many cups of coffee ___ today?', ['have you been drinking', 'have you drunk', 'are you drinking', 'do you drink'], 1, 'How many + кількість → present perfect simple.'],
  ['The company ___ electric cars since 2015.', ['has been producing', 'produces', 'is producing', 'produced'], 0, 'since 2015 + процес, що триває → has been producing.'],
]

const TIME_PREPS: Q[] = [
  ['You must hand in the essay ___ Friday at the latest.', ['until', 'by', 'during', 'for'], 1, 'by = «не пізніше ніж» (дедлайн). until = «аж до» (дія триває).'],
  ['The shop is open ___ 9 p.m. every day.', ['by', 'until', 'during', 'since'], 1, 'until — дія триває до моменту (відкрито до 9).'],
  ['Please don’t use your phone ___ the exam.', ['during', 'for', 'while', 'since'], 0, 'during + іменник (the exam). while + речення (while you are writing).'],
  ['She has worked here ___ 2019.', ['for', 'during', 'since', 'by'], 2, 'since + точка відліку (рік).'],
  ['We stayed in Lviv ___ two weeks.', ['during', 'since', 'for', 'by'], 2, 'for + тривалість (two weeks).'],
  ['I fell asleep ___ the film.', ['while', 'during', 'for', 'until'], 1, 'during + іменник. «while the film» — помилка (while + речення).'],
  ['By the time you read this, I ___ to Canada.', ['will fly', 'will have flown', 'fly', 'am flying'], 1, 'By the time + present → future perfect (will have + V3).'],
  ['They didn’t leave ___ the rain had stopped.', ['by', 'until', 'during', 'since'], 1, 'not … until = «не раніше ніж».'],
  ['___ his stay in Prague, he visited every museum.', ['While', 'During', 'For', 'Since'], 1, 'During + іменник (his stay).'],
  ['The report needs to be ready ___ next Monday.', ['until', 'by', 'during', 'for'], 1, 'Дедлайн → by.'],
  ['I’ll wait here ___ you come back.', ['by', 'until', 'during', 'for'], 1, 'until + речення: чекатиму, доки не повернешся.'],
  ['He was silent ___ the whole meeting.', ['throughout', 'since', 'by', 'until'], 0, 'throughout = «протягом усього (від початку до кінця)».'],
]

// ───────── Week 3 ─────────
const FUTURE: Q[] = [
  ['Look at those dark clouds! It ___ rain.', ['will', 'is going to', 'rains', 'is raining'], 1, 'Прогноз на основі того, що бачимо зараз → be going to.'],
  ['“The phone’s ringing.” “OK, I ___ it.”', ['am going to answer', 'answer', 'will answer', 'am answering'], 2, 'Спонтанне рішення в момент мовлення → will.'],
  ['I ___ my grandparents this weekend — I’ve already bought the tickets.', ['will visit', 'visit', 'am visiting', 'would visit'], 2, 'Домовленість на найближче майбутнє (квитки куплено) → present continuous.'],
  ['The train ___ at 6.15 tomorrow morning.', ['leaves', 'will be leaving', 'is going to leave', 'has left'], 0, 'Офіційний розклад → present simple.'],
  ['By 2030, scientists ___ a cure for this disease, I believe.', ['find', 'will find', 'will have found', 'are finding'], 2, 'By + момент у майбутньому → future perfect (will have + V3).'],
  ['This time tomorrow, I ___ on a beach in Greece.', ['lie', 'will be lying', 'will have lain', 'am going to lie'], 1, 'Процес у конкретний момент майбутнього → future continuous.'],
  ['I’ll call you as soon as I ___ home.', ['will get', 'get', 'am going to get', 'got'], 1, 'Після as soon as / when / before / until про майбутнє → present simple, НЕ will.'],
  ['By the end of this year, she ___ here for a decade.', ['works', 'will work', 'will have worked', 'is working'], 2, 'By the end of this year + період → future perfect.'],
  ['Don’t worry, I promise I ___ anyone.', ['won’t tell', 'am not telling', 'don’t tell', 'am not going to tell'], 0, 'Обіцянка → will / won’t.'],
  ['The winners ___ at the ceremony tomorrow evening.', ['will announce', 'will be announced', 'are announcing', 'announce'], 1, 'Переможців оголосять (хтось інший) → майбутнє в пасиві: will be + V3.'],
  ['When I ___ university, I want to travel.', ['will finish', 'finish', 'am finishing', 'will have finished'], 1, 'when + майбутнє → present simple.'],
  ['Hurry up! The film ___ by the time we get there.', ['will start', 'will have started', 'starts', 'is starting'], 1, 'by the time we get there → дія завершиться раніше → future perfect.'],
]

const PASSIVE: Q[] = [
  ['The museum ___ in 1890.', ['built', 'was built', 'has been built', 'is built'], 1, 'Пасив, минуле з датою: was + V3.'],
  ['English ___ in many countries around the world.', ['speaks', 'is spoken', 'is speaking', 'has spoken'], 1, 'Загальний факт у пасиві: is + V3.'],
  ['The new hospital ___ at the moment.', ['is building', 'is being built', 'has built', 'builds'], 1, 'Процес зараз у пасиві: is being + V3.'],
  ['Three people ___ in the accident so far.', ['have injured', 'have been injured', 'were injuring', 'are injured'], 1, 'so far → present perfect passive: have been + V3.'],
  ['The results ___ next week.', ['will announce', 'will be announced', 'are announcing', 'announced'], 1, 'Майбутнє в пасиві: will be + V3.'],
  ['When I got there, the meeting ___.', ['was cancelled', 'had been cancelled', 'has been cancelled', 'cancelled'], 1, 'Раніше за інший момент у минулому + пасив → had been + V3.'],
  ['The problem must ___ immediately.', ['solve', 'be solved', 'been solved', 'solving'], 1, 'Модальне дієслово + пасив: must be + V3.'],
  ['He is said ___ very rich.', ['to be', 'being', 'be', 'that he is'], 0, 'Безособовий пасив: He is said to be… = Кажуть, що він…'],
  ['The report ___ by the time the manager arrives.', ['will finish', 'will have been finished', 'will be finishing', 'finishes'], 1, 'Future perfect passive: will have been + V3.'],
  ['My car ___ when I came out of the shop.', ['was being towed away', 'towed away', 'had towed away', 'is towed away'], 0, 'Процес у минулому в пасиві: was being + V3.'],
  ['It ___ that the planet is getting warmer.', ['believes', 'is believed', 'has believed', 'is believing'], 1, 'It is believed that… — «вважається, що…».'],
  ['These letters should ___ last week.', ['have sent', 'have been sent', 'be sent', 'been sent'], 1, 'should have + been + V3: мали б надіслати (але не надіслали), пасив.'],
]

// ───────── Week 4 ─────────
const CONDITIONALS: Q[] = [
  ['If you heat ice, it ___.', ['melts', 'will melt', 'would melt', 'melted'], 0, 'Zero conditional (загальний факт): if + present, present.'],
  ['If it ___ tomorrow, we’ll stay at home.', ['will rain', 'rains', 'rained', 'would rain'], 1, 'First conditional: if + present simple, will + V. Після if не ставимо will.'],
  ['If I ___ more money, I would travel around the world.', ['have', 'had', 'would have', 'will have'], 1, 'Second conditional (нереальне зараз): if + past simple, would + V.'],
  ['If she ___ harder, she would have passed the exam.', ['studied', 'had studied', 'would study', 'has studied'], 1, 'Third conditional (нереальне минуле): if + had + V3, would have + V3.'],
  ['___ you leave right now, you’ll miss the last bus. Hurry!', ['If', 'Unless', 'When', 'In case'], 1, 'Unless = if not: якщо не вийдеш зараз, пропустиш автобус.'],
  ['If I ___ you, I would apologise.', ['am', 'was being', 'were', 'will be'], 2, 'If I were you — стала форма поради (were для всіх осіб).'],
  ['You can borrow my car ___ you drive carefully.', ['unless', 'provided that', 'even if', 'in case'], 1, 'provided that = «за умови, що».'],
  ['If we had left earlier, we ___ stuck in traffic.', ['wouldn’t get', 'won’t get', 'wouldn’t have got', 'didn’t get'], 2, 'Третій тип: would have + V3.'],
  ['If he had taken the job, he ___ in London now.', ['would live', 'would have lived', 'will live', 'lives'], 0, 'Змішаний тип: умова в минулому (had taken) → результат зараз (now) → would + V.'],
  ['Take an umbrella ___ it rains.', ['unless', 'in case', 'provided', 'if not'], 1, 'in case = «про всяк випадок, якщо».'],
  ['I wouldn’t do that if I ___ you.', ['were', 'am', 'had been', 'will be'], 0, 'If I were you.'],
  ['Had I known about the problem, I ___ you.', ['would help', 'will help', 'would have helped', 'helped'], 2, 'Інверсія замість if: Had I known = If I had known → would have helped.'],
]

const MODAL_PERFECTS: Q[] = [
  ['The ground is wet. It ___ during the night.', ['must rain', 'must have rained', 'can’t have rained', 'should rain'], 1, 'Упевнений висновок про минуле → must have + V3.'],
  ['She ___ the message — she wasn’t online all day.', ['must have read', 'can’t have read', 'should have read', 'needn’t have read'], 1, 'Упевненість, що НЕ сталося → can’t have + V3.'],
  ['You ___ me you were coming! I would have cooked dinner.', ['must have told', 'should have told', 'can’t have told', 'might tell'], 1, 'Докір / жаль про минуле → should have + V3 (треба було сказати).'],
  ['I’m not sure where my keys are. I ___ them at work.', ['might have left', 'must leave', 'should have left', 'can’t have left'], 0, 'Можливість у минулому (не впевнена) → might / may / could have + V3.'],
  ['We ___ so much food — half of it is still in the fridge.', ['mustn’t have bought', 'needn’t have bought', 'can’t have bought', 'shouldn’t buy'], 1, 'needn’t have + V3 = зробили, але це було непотрібно.'],
  ['He ___ the accident if he had been more careful.', ['could have avoided', 'must have avoided', 'can avoid', 'should avoid'], 0, 'Нереалізована можливість → could have + V3.'],
  ['They’re late. They ___ the wrong train.', ['should take', 'may have taken', 'must take', 'needn’t have taken'], 1, 'Можливе пояснення в минулому → may have + V3.'],
  ['You ___ the window open. Now the room is freezing.', ['shouldn’t have left', 'mustn’t leave', 'can’t have left', 'needn’t have left'], 0, 'Критика минулої дії → shouldn’t have + V3.'],
  ['That ___ Tom you saw — he’s in Spain this week.', ['must have been', 'can’t have been', 'should have been', 'might be'], 1, 'Логічно неможливо → can’t have been.'],
  ['I ___ harder for the test. I’m disappointed with my result.', ['should have studied', 'must have studied', 'could study', 'needn’t have studied'], 0, 'Жаль про власну дію → should have + V3.'],
  ['She speaks perfect French. She ___ in France for years.', ['must have lived', 'can’t have lived', 'should live', 'needn’t have lived'], 0, 'Логічний висновок → must have lived.'],
  ['You ___ come to the airport — I could have taken a taxi.', ['mustn’t have', 'needn’t have', 'can’t have', 'shouldn’t'], 1, 'Непотрібна дія, яку зробили → needn’t have come.'],
]

// ───────── Week 5 ─────────
const GERUND_INF: Q[] = [
  ['I regret ___ him the truth — now he’s upset.', ['to tell', 'telling', 'tell', 'to have told'], 1, 'regret + -ing = шкодую, що зробила. (regret to inform = з жалем повідомляю.)'],
  ['She insisted on ___ for the meal.', ['to pay', 'pay', 'paying', 'paid'], 2, 'Після прийменника (on) → -ing.'],
  ['Many residents object to ___ a new road through the park.', ['build', 'building', 'to build', 'be built'], 1, 'object TO — to тут прийменник → -ing. Пастка Scio!'],
  ['Remember ___ the door when you leave.', ['locking', 'to lock', 'lock', 'locked'], 1, 'remember + to-inf = не забудь зробити (у майбутньому).'],
  ['I remember ___ this film as a child.', ['to watch', 'watching', 'watch', 'to have watched'], 1, 'remember + -ing = пам’ятаю, що робила (спогад).'],
  ['He stopped ___ because it was bad for his health.', ['to smoke', 'smoking', 'smoke', 'smoked'], 1, 'stop + -ing = кинути робити. (stop to smoke = зупинитися, щоб покурити.)'],
  ['We can’t afford ___ a new car this year.', ['buying', 'to buy', 'buy', 'bought'], 1, 'afford + to-inf.'],
  ['I’m looking forward to ___ you next week.', ['see', 'seeing', 'to see', 'seen'], 1, 'look forward TO + -ing.'],
  ['She avoided ___ the question.', ['to answer', 'answering', 'answer', 'answered'], 1, 'avoid + -ing.'],
  ['They decided ___ the trip because of the storm.', ['postponing', 'to postpone', 'postpone', 'postponed'], 1, 'decide + to-inf.'],
  ['It’s no use ___ about it now.', ['to complain', 'complaining', 'complain', 'complained'], 1, 'It’s no use / It’s worth / can’t help + -ing.'],
  ['Despite being ill, she managed ___ the exam.', ['passing', 'to pass', 'pass', 'passed'], 1, 'manage + to-inf (вдалося зробити).'],
]

const USED_TO: Q[] = [
  ['When I was a child, I ___ climb trees every day.', ['used to', 'am used to', 'get used to', 'was used to'], 0, 'used to + V = звичка в минулому, якої вже немає.'],
  ['I’ve lived in Prague for a year, so I ___ the cold winters now.', ['used to', 'am used to', 'use to', 'used'], 1, 'be used to + іменник/-ing = звикла (вже не дивно).'],
  ['It took her months to ___ driving on the left.', ['use to', 'be used to', 'get used to', 'used to'], 2, 'get used to + -ing = звикати (процес).'],
  ['He ___ to live in Kyiv, but now he lives in Vienna.', ['use', 'used', 'is used', 'got used'], 1, 'used to live — колись жив.'],
  ['Did you ___ play the piano?', ['used to', 'use to', 'using to', 'be used to'], 1, 'У питанні з did → use to (без -d).'],
  ['I’m not used to ___ up so early.', ['get', 'getting', 'got', 'to get'], 1, 'be used TO + -ing (to — прийменник).'],
  ['You’ll soon get used to ___ in a big city.', ['live', 'living', 'lived', 'to live'], 1, 'get used to + -ing.'],
  ['There ___ be a cinema here, but it closed years ago.', ['is used to', 'used to', 'gets used to', 'was used to'], 1, 'There used to be… = колись тут був…'],
  ['She didn’t ___ like vegetables, but now she loves them.', ['used to', 'use to', 'get used to', 'be used to'], 1, 'didn’t use to (без -d після did).'],
  ['Working at night is hard, but nurses ___ it.', ['use to', 'are used to', 'used to', 'get use to'], 1, 'be used to it = звиклі до цього.'],
  ['I can’t ___ the noise from the street.', ['get used to', 'used to', 'use to', 'be use to'], 0, 'can’t get used to — не можу звикнути.'],
  ['My grandfather ___ walk to work, even in winter.', ['would', 'was used to', 'got used to', 'is used to'], 0, 'would + V теж описує повторювану дію в минулому (як used to), але лише дії, не стани.'],
]

const HAVE_DONE: Q[] = [
  ['My hair is far too long, so I’m going to the hairdresser’s to ___.', ['have cut my hair', 'have my hair cut', 'having my hair cut', 'have my hair cutting'], 1, 'have + об’єкт + V3 = хтось інший зробить для мене (перукар).'],
  ['We had our house ___ last summer.', ['paint', 'painting', 'painted', 'to paint'], 2, 'have sth + V3 (painted).'],
  ['She’s getting her car ___ at the moment.', ['repaired', 'repair', 'repairing', 'to repair'], 0, 'get sth done = have sth done (розмовніше).'],
  ['He had his wallet ___ on the train.', ['steal', 'stolen', 'stealing', 'to steal'], 1, 'have sth done також про неприємності, що сталися з вами: в нього вкрали гаманець.'],
  ['You should ___ your eyes tested.', ['have', 'make', 'do', 'let'], 0, 'have your eyes tested — перевірити зір (у лікаря).'],
  ['Where do you usually ___?', ['have cut your hair', 'have your hair cut', 'cut your hair by someone', 'get cut your hair'], 1, 'Порядок слів: have + your hair + cut.'],
  ['I need to get my phone ___ — the screen is broken.', ['fix', 'fixing', 'fixed', 'to fix'], 2, 'get + об’єкт + V3.'],
  ['They’re having a new kitchen ___.', ['install', 'installed', 'installing', 'to install'], 1, 'having … installed — їм встановлюють.'],
  ['Have you ever had your photo ___ by a professional?', ['take', 'took', 'taken', 'taking'], 2, 'had your photo taken.'],
  ['The company had the documents ___ into English.', ['translate', 'translated', 'translating', 'to translate'], 1, 'had the documents translated.'],
  ['I must ___ the report checked before Friday.', ['get', 'make', 'do', 'let'], 0, 'get the report checked.'],
  ['She had her bag ___ at the airport.', ['search', 'searched', 'searching', 'to search'], 1, 'had her bag searched — їй обшукали сумку.'],
]

// ───────── Week 6 ─────────
const DEP_PREPS: Q[] = [
  ['Some people are more prone ___ headaches than others.', ['of', 'to', 'for', 'with'], 1, 'prone TO.'],
  ['There has been a sharp decrease ___ the number of visitors.', ['of', 'on', 'in', 'at'], 2, 'decrease / increase / rise / fall IN + те, що змінюється. (a decrease OF 10% — на скільки.)'],
  ['Experts attribute the rise in temperatures ___ human activity.', ['to', 'for', 'on', 'with'], 0, 'attribute sth TO sth.'],
  ['There is still some doubt as ___ whether the plan will work.', ['for', 'of', 'to', 'about'], 2, 'as TO = щодо.'],
  ['The team consists ___ five scientists and two engineers.', ['in', 'from', 'of', 'with'], 2, 'consist OF (складатися з).'],
  ['Many families rely ___ the local food bank.', ['in', 'on', 'to', 'of'], 1, 'rely ON.'],
  ['She is very good ___ explaining difficult ideas.', ['in', 'at', 'on', 'with'], 1, 'good AT.'],
  ['The success of the project depends ___ good planning.', ['of', 'from', 'on', 'to'], 2, 'depend ON.'],
  ['He was accused ___ stealing the documents.', ['for', 'of', 'with', 'about'], 1, 'accuse sb OF.'],
  ['Students who take part ___ the study will receive a certificate.', ['on', 'at', 'in', 'to'], 2, 'take part IN.'],
  ['The new rules apply ___ everyone, including teachers.', ['for', 'to', 'on', 'with'], 1, 'apply TO.'],
  ['She has a strong interest ___ marine biology.', ['for', 'on', 'in', 'about'], 2, 'interest IN.'],
]

const LINKERS: Q[] = [
  ['___ the heavy rain, the match went ahead.', ['Although', 'Despite', 'However', 'Whereas'], 1, 'Despite + іменник. Although + речення.'],
  ['___ it was raining heavily, the match went ahead.', ['Despite', 'In spite of', 'Although', 'However'], 2, 'Although + повне речення (it was raining).'],
  ['My sister loves sport, ___ I prefer reading.', ['despite', 'whereas', 'however', 'in spite'], 1, 'whereas — протиставлення двох фактів у одному реченні.'],
  ['The plan was expensive. ___, it was approved.', ['Although', 'Despite', 'Nevertheless', 'Whereas'], 2, 'Nevertheless / However — на початку нового речення, після крапки, з комою.'],
  ['In spite of ___ tired, she finished the race.', ['she was', 'being', 'be', 'to be'], 1, 'In spite of / Despite + -ing.'],
  ['The flight was cancelled ___ bad weather.', ['because', 'due to', 'although', 'so that'], 1, 'due to + іменник. because + речення.'],
  ['She saved money ___ she could buy a laptop.', ['in order to', 'so that', 'due to', 'despite'], 1, 'so that + речення (з can/could). in order to + дієслово.'],
  ['He took a taxi ___ be on time.', ['so that', 'in order to', 'because of', 'whereas'], 1, 'in order to + V.'],
  ['___ the fact that he was ill, he went to work.', ['Although', 'Despite', 'However', 'Even'], 1, 'Despite the fact that + речення.'],
  ['You can come with us, ___ you don’t mind waiting.', ['provided', 'despite', 'whereas', 'due to'], 0, 'provided (that) = за умови, що.'],
  ['The first option is cheap. The second, ___, is much faster.', ['although', 'despite', 'by comparison', 'so that'], 2, 'by comparison = для порівняння.'],
  ['___ his efforts, he failed the test.', ['Although', 'Even though', 'Despite', 'Whereas'], 2, 'Despite + іменник (his efforts).'],
]

// ───────── Week 7 ─────────
const RELATIVES: Q[] = [
  ['The woman ___ lives next door is a doctor.', ['which', 'who', 'whose', 'where'], 1, 'who — для людей.'],
  ['This is the house ___ I grew up.', ['which', 'that', 'where', 'whose'], 2, 'where — для місця (= in which).'],
  ['That’s the student ___ essay won the prize.', ['who', 'whose', 'which', 'that'], 1, 'whose — чий / чия.'],
  ['My laptop, ___ I bought last year, has already broken.', ['that', 'which', 'what', 'who'], 1, 'Non-defining (з комами) → which, НЕ that.'],
  ['The film ___ we watched last night was boring.', ['what', 'who', 'which', 'whose'], 2, 'which / that — для предметів. what як сполучник тут неможливий.'],
  ['The town in ___ she was born is very small.', ['that', 'which', 'where', 'who'], 1, 'Після прийменника → which / whom (не that).'],
  ['___ surprised me most was his reaction.', ['That', 'Which', 'What', 'It'], 2, 'What = «те, що» на початку речення.'],
  ['The people to ___ I spoke were very helpful.', ['who', 'whom', 'which', 'that'], 1, 'Після прийменника для людей → whom.'],
  ['She passed all her exams, ___ made her parents very proud.', ['that', 'what', 'which', 'it'], 2, ', which — коментар до всього попереднього речення.'],
  ['Do you remember the day ___ we first met?', ['which', 'when', 'where', 'whose'], 1, 'when — для часу.'],
  ['The scientist, ___ work changed medicine, died in 1955.', ['who', 'whose', 'which', 'whom'], 1, 'whose work — чия робота.'],
  ['Is there anything ___ I can do to help?', ['what', 'that', 'who', 'whose'], 1, 'Після anything / everything / nothing → that (або нічого).'],
]

const QUANTIFIERS: Q[] = [
  ['Very ___ people came to the meeting, so it was cancelled.', ['little', 'few', 'a little', 'much'], 1, 'few + злічувані = мало (недостатньо).'],
  ['There’s ___ milk left — we need to buy some.', ['few', 'a few', 'little', 'many'], 2, 'little + незлічувані = мало.'],
  ['I have ___ friends in Prague, so I don’t feel lonely.', ['a few', 'few', 'little', 'a little'], 0, 'a few = кілька (достатньо, позитивно).'],
  ['___ of my parents speaks English — they both speak only Ukrainian.', ['Both', 'Neither', 'None', 'Either'], 1, 'Neither (з двох) + однина. Обоє не говорять.'],
  ['___ of the twenty students passed the test. It was too difficult.', ['Neither', 'None', 'No', 'Nothing'], 1, 'None of — для трьох і більше.'],
  ['You can take ___ of the two buses — both go to the centre.', ['either', 'neither', 'both', 'all'], 0, 'either = будь-який з двох.'],
  ['She has ___ experience in this field, which is why she got the job.', ['a few', 'few', 'a little', 'many'], 2, 'a little + незлічувані = трохи (позитивно).'],
  ['___ student must bring their own laptop.', ['All', 'Every', 'Both', 'Few'], 1, 'Every + однина.'],
  ['___ my brothers are older than me.', ['Both', 'Either', 'Neither', 'Each'], 0, 'Both + множина (дієслово are).'],
  ['There were ___ problems that we had to stop the project.', ['so much', 'so many', 'such many', 'too much'], 1, 'so many + злічувані у множині.'],
  ['Hardly ___ noticed that he had left.', ['nobody', 'anybody', 'somebody', 'everybody'], 1, 'hardly — уже заперечення → anybody (без подвійного заперечення).'],
  ['___ of the information in the report was out of date.', ['Many', 'A number', 'Much', 'Few'], 2, 'information — незлічуване → much.'],
]

const COMPARISONS: Q[] = [
  ['This flat is twice ___ big as our old one.', ['so', 'as', 'more', 'than'], 1, 'twice / three times + as … as.'],
  ['The new model is ___ more expensive than the old one.', ['very', 'far', 'too', 'so'], 1, 'Підсилення порівняння: far / much / a lot + more. «very more» — помилка.'],
  ['The ___ you practise, the better you get.', ['much', 'more', 'most', 'many'], 1, 'The more …, the better … — подвійне порівняння.'],
  ['This is by ___ the best book I’ve read this year.', ['much', 'far', 'most', 'very'], 1, 'by far + найвищий ступінь.'],
  ['He isn’t ___ tall as his brother.', ['so', 'such', 'more', 'than'], 0, 'not as / not so … as.'],
  ['Prices are rising ___ than last year.', ['quick', 'more quickly', 'most quickly', 'quicklier'], 1, 'Порівняння прислівника: more quickly.'],
  ['It was ___ worse than we expected.', ['very', 'much', 'more', 'most'], 1, 'much worse.'],
  ['She is the ___ of the three sisters.', ['taller', 'tallest', 'more tall', 'most tall'], 1, 'Із трьох і більше → найвищий ступінь: the tallest.'],
  ['The city has three times ___ many cars as it did in 1990.', ['so', 'as', 'more', 'much'], 1, 'three times as many … as.'],
  ['The film was less interesting ___ the book.', ['as', 'than', 'that', 'like'], 1, 'less … than.'],
  ['Of the two options, the train is ___ cheaper.', ['the', 'a', 'more', 'most'], 0, 'Порівняння двох без іменника після прикметника: the cheaper (of the two).'],
  ['The situation is getting ___.', ['worse and worse', 'more and more bad', 'worst and worst', 'badly and badly'], 0, 'Поступова зміна: worse and worse / more and more difficult.'],
]

const T = (id: string, week: number, title: string, ua: string, rule: GrammarTopic['rule'], rows: Q[]): GrammarTopic => ({ id, week, title, ua, rule, items: qs(id, week, rows) })

export const GRAMMAR_2: GrammarTopic[] = [
  T('past-perfect', 2, 'Past perfect', 'Past perfect (+ пасив: hadn’t been cleaned for)', [
    { head: 'had + V3 — earlier past', ua: 'Дія, що сталася раніше за іншу дію в минулому.', examples: ['When we arrived, the film had already started.'] },
    { head: 'Passive: had been + V3', ua: 'Кімнату не прибирали тижнями (до того моменту).', examples: ['The room hadn’t been cleaned for weeks.'] },
    { head: 'had been + -ing', ua: 'Тривала дія до моменту в минулому.', examples: ['The streets were wet — it had been raining.'] },
    { head: 'Scio trap', ua: 'By the time / after / before / It was the first time → часто past perfect. Hardly / No sooner на початку → інверсія: Hardly had I…', examples: ['Hardly had I got home when the phone rang.'] },
  ], PAST_PERFECT),
  T('pp-continuous', 2, 'Present perfect continuous', 'Present perfect continuous vs simple', [
    { head: 'have been + -ing — process', ua: 'Тривала дія від минулого до зараз; акцент на процесі або видимому наслідку.', examples: ['I’ve been waiting for an hour.', 'Your eyes are red — have you been crying?'] },
    { head: 'have + V3 — result / number', ua: 'Результат, кількість (how many, so far, three times).', examples: ['She has written three novels.'] },
    { head: 'Scio trap', ua: 'Дієслова стану (know, believe, own, understand) — тільки simple: I have known him for years.', examples: ['✗ I have been knowing him.', '✓ I have known him.'] },
  ], PP_CONTINUOUS),
  T('time-preps', 2, 'for · since · by · until · during', 'Прийменники часу', [
    { head: 'by vs until', ua: 'by — дедлайн (не пізніше ніж). until — дія триває аж до моменту.', examples: ['Finish it by Friday.', 'The shop is open until 9.'] },
    { head: 'during vs while vs for', ua: 'during + іменник; while + речення; for + тривалість.', examples: ['during the exam', 'while I was writing', 'for two weeks'] },
    { head: 'since / throughout', ua: 'since + точка відліку; throughout — протягом усього часу.', examples: ['since 2019', 'throughout the meeting'] },
  ], TIME_PREPS),
  T('future', 3, 'Future forms', 'Майбутні форми, future perfect', [
    { head: 'will', ua: 'Спонтанне рішення, обіцянка, прогноз-думка.', examples: ['I’ll answer it!', 'I won’t tell anyone.'] },
    { head: 'be going to', ua: 'План-намір або прогноз за ознаками зараз.', examples: ['Look at the clouds — it’s going to rain.'] },
    { head: 'present continuous / simple', ua: 'Домовленість (I’m visiting…) / розклад (The train leaves at 6).', examples: ['I’m meeting Ann tonight.', 'The film starts at 8.'] },
    { head: 'future perfect & continuous', ua: 'will have + V3 — завершиться ДО моменту (by…). will be + -ing — процес у момент майбутнього.', examples: ['By 2030 they will have finished.', 'This time tomorrow I’ll be flying.'] },
    { head: 'Scio trap', ua: 'Після when / as soon as / until / before / if про майбутнє — present simple, не will.', examples: ['✓ I’ll call you when I get home.'] },
  ], FUTURE),
  T('passive', 3, 'Passive in all tenses', 'Пасив у всіх часах', [
    { head: 'be + V3', ua: 'Час показує дієслово be: is built / was built / is being built / has been built / will be built / had been built.', examples: ['The hospital is being built.', 'Three people have been injured.'] },
    { head: 'Modals + be + V3', ua: 'must be solved, should have been sent.', examples: ['The letters should have been sent last week.'] },
    { head: 'It is said / He is said to…', ua: 'Безособовий пасив — частий у текстах Scio.', examples: ['It is believed that…', 'He is said to be rich.'] },
  ], PASSIVE),
  T('conditionals', 4, 'Conditionals 0–3, unless', 'Умовні речення 0–3, unless, provided', [
    { head: '0 & 1', ua: 'If + present → present (факт) / will (реальне майбутнє).', examples: ['If you heat ice, it melts.', 'If it rains, we’ll stay in.'] },
    { head: '2 — unreal now', ua: 'If + past, would + V. If I were you…', examples: ['If I had more money, I would travel.'] },
    { head: '3 — unreal past', ua: 'If + had V3, would have V3.', examples: ['If she had studied, she would have passed.'] },
    { head: 'unless / provided / in case', ua: 'unless = if not; provided (that) = за умови; in case = про всяк випадок. Had I known = If I had known.', examples: ['Unless you leave now, you’ll miss it.'] },
  ], CONDITIONALS),
  T('modal-perfects', 4, 'Modal perfects', 'must have / can’t have / should have / might have / needn’t have', [
    { head: 'must / can’t have + V3', ua: 'Упевнений висновок про минуле: так було / так не могло бути.', examples: ['It must have rained.', 'She can’t have read it.'] },
    { head: 'might / may / could have', ua: 'Можливо, так було.', examples: ['I might have left them at work.'] },
    { head: 'should(n’t) have', ua: 'Докір або жаль: треба було / не треба було.', examples: ['You should have told me!'] },
    { head: 'needn’t have', ua: 'Зробили, але це було непотрібно.', examples: ['We needn’t have bought so much food.'] },
  ], MODAL_PERFECTS),
  T('gerund-inf', 5, 'Gerund vs infinitive', 'regret, insist on, object to, remember, stop, try', [
    { head: 'After prepositions → -ing', ua: 'insist on, object to, look forward to, be used to — to тут прийменник!', examples: ['They object to building the road.'] },
    { head: '+ to-inf', ua: 'decide, afford, hope, plan, refuse, manage.', examples: ['We can’t afford to buy it.'] },
    { head: '+ -ing', ua: 'avoid, enjoy, mind, suggest, it’s no use, can’t help.', examples: ['She avoided answering.'] },
    { head: 'Change of meaning', ua: 'remember / forget / regret / stop / try: -ing = про минуле або «перестати»; to-inf = про майбутнє або «з метою».', examples: ['Remember to lock the door.', 'I remember watching it.'] },
  ], GERUND_INF),
  T('used-to', 5, 'used to · be used to · get used to', 'Звички і звикання', [
    { head: 'used to + V', ua: 'Звичка в минулому, якої вже немає. Питання/заперечення: did… use to.', examples: ['I used to climb trees.', 'Did you use to…?'] },
    { head: 'be used to + -ing', ua: 'Звикла (вже нормально).', examples: ['I’m used to cold winters.'] },
    { head: 'get used to + -ing', ua: 'Звикати (процес).', examples: ['It took months to get used to driving on the left.'] },
  ], USED_TO),
  T('have-done', 5, 'have something done', 'have / get sth done', [
    { head: 'have + object + V3', ua: 'Хтось інший робить це для мене.', examples: ['I had my hair cut.', 'We’re having the kitchen installed.'] },
    { head: 'get + object + V3', ua: 'Те саме, розмовніше.', examples: ['I need to get my phone fixed.'] },
    { head: 'Bad experiences', ua: 'Неприємність, що сталася з вами.', examples: ['He had his wallet stolen.'] },
  ], HAVE_DONE),
  T('dep-preps', 6, 'Dependent prepositions', 'prone to, decrease in, attribute to, as to, consist of, rely on…', [
    { head: 'Learn them as chunks', ua: 'Прийменник «прив’язаний» до слова — вчи разом.', examples: ['prone to', 'attribute sth to', 'consist of', 'rely on', 'depend on', 'accuse sb of', 'take part in', 'apply to'] },
    { head: 'Trends', ua: 'increase / decrease / rise / fall IN sth (у чому) — OF 10% (на скільки).', examples: ['a decrease in visitors', 'a rise of 5%'] },
  ], DEP_PREPS),
  T('linkers', 6, 'despite · although · whereas', 'Сполучники протиставлення, причини, мети', [
    { head: 'despite / in spite of + noun / -ing', ua: 'Despite the rain / Despite being tired / Despite the fact that…', examples: ['Despite the rain, we went.'] },
    { head: 'although / even though + clause', ua: 'Although it was raining, we went.', examples: [] },
    { head: 'whereas / however / nevertheless', ua: 'whereas — у межах речення; however / nevertheless — після крапки, з комою.', examples: ['I like tea, whereas she prefers coffee.', 'It was late. However, we stayed.'] },
    { head: 'due to / so that / in order to', ua: 'due to + іменник; so that + речення; in order to + дієслово.', examples: ['due to bad weather', 'so that she could buy', 'in order to be on time'] },
  ], LINKERS),
  T('relatives', 7, 'Relative clauses', 'who / which / whose / where / that', [
    { head: 'who / which / that / whose / where / when', ua: 'who — люди; which — речі; whose — чий; where — місце; when — час.', examples: ['the woman who lives next door', 'the house where I grew up'] },
    { head: 'Non-defining (commas) → no “that”', ua: 'My laptop, which I bought last year, … (не that).', examples: [] },
    { head: 'Preposition + which / whom', ua: 'the town in which…, the people to whom…', examples: [] },
    { head: ', which = the whole idea', ua: 'She passed, which made her parents proud.', examples: [] },
  ], RELATIVES),
  T('quantifiers', 7, 'few · little · neither · none', 'Квантори', [
    { head: 'few / a few — countable', ua: 'few = мало (негатив), a few = кілька (позитив).', examples: [] },
    { head: 'little / a little — uncountable', ua: 'little = мало, a little = трохи.', examples: [] },
    { head: 'both / either / neither — two', ua: 'both + множина; either = будь-який з двох; neither = жоден з двох (однина).', examples: [] },
    { head: 'none / every / each — three+', ua: 'None of the students…; every / each + однина.', examples: [] },
  ], QUANTIFIERS),
  T('comparisons', 7, 'twice as … as · far more', 'Порівняння', [
    { head: 'X times as … as', ua: 'twice as big as, three times as many as.', examples: [] },
    { head: 'Intensifiers', ua: 'far / much / a lot + comparative; by far + superlative. Не «very more».', examples: ['far more expensive', 'by far the best'] },
    { head: 'the …er, the …er', ua: 'The more you practise, the better you get.', examples: [] },
  ], COMPARISONS),
]
