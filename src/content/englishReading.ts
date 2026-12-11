import type { McqItem } from '../lib/items'
import { SHORT_SC, toItem } from './shortTexts'

/** English reading: short texts (Q24–27) and long texts (Q13–23). All texts are original. */
type Opt = [string, string, string, string]
type Q = [string, Opt, 0 | 1 | 2 | 3, string]

interface Short { week: number; title: string; text: string; q: Q }
interface Long { week: number; title: string; text: string; qs: Q[] }

const SHORT: Short[] = [
  { week: 1, title: 'Notice at a swimming pool', text:
`From Monday 4 March, the main pool will be closed for essential repairs. The children's pool and the sauna will remain open as usual. Members who hold an annual pass will receive one extra month free of charge. We apologise for any inconvenience and expect the main pool to reopen by the end of the month.`,
    q: ['What does the notice say about annual members?', ['They cannot use the sauna in March.', 'They will get some free extra time.', 'They must pay for the children’s pool.', 'They will receive a full refund.'], 1, '«one extra month free of charge» = some free extra time (перефразування!).'] },
  { week: 1, title: 'Email from a colleague', text:
`Hi Tom, I'm afraid I won't make it to the meeting this afternoon — my train has been cancelled and the next one doesn't get in until five. I've sent Laura my notes on the budget, so she can present them for me. Could you let me know what's decided about the new office? Thanks, Sara`,
    q: ['Why is Sara writing?', ['To ask Tom to present the budget.', 'To explain why she will miss a meeting.', 'To complain about the train service.', 'To invite Tom to visit the new office.'], 1, 'Головна мета — пояснити відсутність. Бюджет представить Laura, не Tom.'] },
  { week: 2, title: 'Museum website', text:
`Our museum is free to enter, although donations are always welcome. Special exhibitions, however, require a ticket, which can be bought online or at the entrance. Please note that large bags must be left in the cloakroom, and photography is permitted everywhere except in the temporary exhibition halls.`,
    q: ['Which statement is true according to the text?', ['Visitors must pay to enter the museum.', 'Photos may not be taken anywhere in the museum.', 'Some exhibitions are not free.', 'Tickets can only be bought online.'], 2, 'Special exhibitions require a ticket → деякі виставки платні.'] },
  { week: 2, title: 'Advertisement', text:
`Looking for a part-time job that fits around your studies? City Bikes is recruiting delivery riders for evenings and weekends. You choose your hours, and we provide the bike, helmet and phone. No experience is needed, but you must be over eighteen and have a good knowledge of the city centre.`,
    q: ['Who is the advert mainly aimed at?', ['Experienced professional cyclists.', 'Students looking for flexible work.', 'People who own their own bikes.', 'Tourists visiting the city.'], 1, '«fits around your studies», «you choose your hours» → студенти, гнучкий графік.'] },
  { week: 3, title: 'Message from a landlord', text:
`Dear tenants, the water supply to the building will be switched off on Thursday between 9 a.m. and 1 p.m. while engineers replace an old pipe. Please make sure you have enough drinking water for that period. If the work takes longer than expected, I will inform you by text message.`,
    q: ['What will the landlord do if there is a delay?', ['Provide bottled water to tenants.', 'Send tenants a message.', 'Ask the engineers to come back on Friday.', 'Reduce the rent for that month.'], 1, '«I will inform you by text message» = send a message.'] },
  { week: 3, title: 'Review of a café', text:
`The new café on Mill Street certainly looks the part, with its stylish furniture and huge windows. Sadly, the coffee does not match the décor. My cappuccino was lukewarm, and the cake, though beautifully presented, tasted as if it had been made several days earlier. The staff were friendly, but that was not enough to bring me back.`,
    q: ['What is the writer’s overall opinion of the café?', ['Very positive', 'Mostly negative', 'Neutral', 'Mixed but mainly positive'], 1, 'Позитив лише про вигляд і персонал; «not enough to bring me back» → загалом негативна.'] },
  { week: 4, title: 'Library rules', text:
`Students may borrow up to five books at a time for a period of three weeks. Books can be renewed online unless another reader has reserved them. Late returns are charged at 20 cents per day. Lost or damaged books must be replaced or paid for in full.`,
    q: ['When is it NOT possible to renew a book?', ['When it is more than three weeks old.', 'When someone else has reserved it.', 'When the student has five books.', 'When the book is damaged.'], 1, '«unless another reader has reserved them» → якщо хтось зарезервував, продовжити не можна.'] },
  { week: 5, title: 'Text message', text:
`Hi! Just landed — flight was delayed by two hours, so there's no point meeting at the restaurant now. Why don't you come to the hotel instead? I'll leave your name at reception. Should be there by 9. Can't wait to see you! M`,
    q: ['What does M suggest?', ['Meeting at the restaurant later.', 'Meeting at the hotel.', 'Cancelling the meeting.', 'Meeting at the airport.'], 1, '«Why don’t you come to the hotel instead?» — пропозиція зустрітися в готелі.'] },
  { week: 6, title: 'University announcement', text:
`Due to the high number of applications, the deadline for the summer research programme has been extended by one week. Applicants who have already submitted their forms do not need to do anything. Those who have not yet applied should note that no further extensions will be granted.`,
    q: ['What does the announcement say?', ['The programme has been cancelled.', 'Applicants must submit their forms again.', 'There is now more time to apply.', 'The deadline may be extended again.'], 2, 'deadline … extended by one week → більше часу. Далі продовжень не буде.'] },
  { week: 6, title: 'Product label', text:
`Store in a cool, dry place away from direct sunlight. Once opened, keep refrigerated and consume within three days. Not suitable for children under three years of age. May contain traces of nuts.`,
    q: ['What should you do after opening the product?', ['Keep it in a dry cupboard.', 'Put it in the fridge.', 'Give it to young children.', 'Eat it immediately.'], 1, '«keep refrigerated» = put it in the fridge.'] },
  { week: 7, title: 'Letter to a newspaper', text:
`I was disappointed to read that the council plans to close our local library. For many elderly residents, it is not just a place to borrow books but one of the few places where they can meet other people. Saving money is important, but surely there are other ways to do it.`,
    q: ['What is the writer’s main point?', ['The library should open longer hours.', 'Elderly people prefer reading at home.', 'The library has a social value beyond books.', 'The council should spend more on books.'], 2, 'Головна думка: бібліотека — місце зустрічей, соціальна цінність.'] },
  { week: 7, title: 'Course description', text:
`This introductory course is designed for complete beginners. No previous knowledge of photography is required, but participants must bring their own camera — a smartphone is not sufficient. By the end of the course, you will be able to take well-composed photos in a variety of lighting conditions.`,
    q: ['What must participants bring?', ['A smartphone', 'A proper camera', 'Examples of their photos', 'Nothing at all'], 1, '«their own camera — a smartphone is not sufficient».'] },
  { week: 8, title: 'Hotel information', text:
`Breakfast is served in the restaurant from 7 to 10 a.m. Guests who need to leave earlier may request a packed breakfast at reception the evening before. Late checkout until 2 p.m. is available for a small fee, subject to availability.`,
    q: ['What can guests who leave very early do?', ['Have breakfast in the restaurant at 6 a.m.', 'Order a packed breakfast the night before.', 'Check out at 2 p.m. for free.', 'Ask for breakfast in their room.'], 1, '«request a packed breakfast at reception the evening before».'] },
]

const LONG: Long[] = [
  { week: 1, title: 'The man who planted a forest', text:
`In 1979, a sixteen-year-old boy named Jadav Payeng noticed hundreds of dead snakes on a sandbar in the Brahmaputra River in north-east India. Floods had washed them onto the sand, and with no trees to provide shade, they had died in the heat. The sight shocked him. When he asked local officials what could be done, they told him that nothing would grow on the sandbar. Jadav decided to prove them wrong.
He began by planting bamboo. Every day, he carried water to the young plants, and when they survived, he moved on to other trees. For more than thirty years he worked almost entirely alone, without any support from the government. Gradually, the bare island turned into a forest of over 500 hectares — larger than New York's Central Park.
The forest did not only bring trees. Birds returned first, followed by deer, rhinoceroses, tigers and a herd of around a hundred elephants, which now visit the forest every year. Ironically, the elephants have sometimes damaged the crops of nearby villages, and Jadav has had to persuade local people not to harm them.
For decades, Jadav's work went almost unnoticed. It was only in 2007, when a journalist came across the forest by chance, that the story became known. Since then, Jadav has received many awards, and a documentary about him has been shown around the world. Yet he has continued to live simply, in a small hut near the forest, and he still plants trees every day.
"Nature is the only thing that gives back more than it takes," he once said. His dream is to plant another forest on a different sandbar — and, he says, he will keep working as long as he is able to.`,
    qs: [
      ['What made Jadav start planting trees?', ['A request from local officials', 'The death of animals on the sandbar', 'A flood that destroyed his village', 'A documentary about forests'], 1, 'Він побачив мертвих змій без тіні.'],
      ['How did the officials react to his question?', ['They offered to help him.', 'They said the land was unsuitable for plants.', 'They asked him to plant bamboo.', 'They ignored him completely.'], 1, '«nothing would grow on the sandbar» = land was unsuitable.'],
      ['Which word is closest in meaning to “bare” in paragraph 2?', ['Empty', 'Wet', 'Small', 'Dangerous'], 0, 'bare island — голий, порожній (без рослин).'],
      ['What problem has the forest caused?', ['It has attracted too many tourists.', 'Elephants have damaged farmers’ crops.', 'The trees have blocked the river.', 'Tigers have attacked villagers.'], 1, 'Слони іноді нищать урожай сусідніх сіл.'],
      ['How did people learn about the forest?', ['Jadav wrote to the government.', 'A journalist found it by accident.', 'It appeared in a scientific report.', 'Villagers told the newspapers.'], 1, '«came across the forest by chance» = found it by accident.'],
      ['What does the last paragraph suggest about Jadav?', ['He plans to stop working soon.', 'He wants to move to a city.', 'He remains committed to his mission.', 'He regrets the attention he received.'], 2, 'Мріє про новий ліс, працюватиме, доки зможе.'],
    ] },
  { week: 2, title: 'Why do we procrastinate?', text:
`Almost everyone has put off an important task at some point, choosing instead to tidy their desk, check their phone or watch "just one more" video. For a long time, procrastination was seen simply as a sign of laziness or poor time management. Recent research, however, suggests that the real cause lies elsewhere.
According to psychologist Dr Tim Pychyl, procrastination is primarily an emotional problem. We delay tasks not because we are lazy, but because they make us feel bad — bored, anxious or insecure. By avoiding the task, we get a short-term sense of relief. Unfortunately, this relief does not last, and the task remains, often accompanied by guilt.
Interestingly, people who procrastinate are frequently perfectionists. Afraid that their work will not be good enough, they find it easier not to start at all. Students, in particular, are prone to this pattern, especially when facing exams or large projects.
So what can be done? Researchers recommend a number of simple strategies. One is to break a large task into very small steps — instead of "write my essay", the first step might be "write the first sentence". Another is to focus on starting rather than finishing: many people find that once they have begun, the task feels much less threatening. It also helps to forgive yourself for past procrastination. A study at Carleton University found that students who forgave themselves for delaying their revision for one exam procrastinated less before the next one.
Finally, experts point out that occasional procrastination is perfectly normal. The goal is not to become a machine that never hesitates, but to understand why we hesitate — and to make sure it does not stop us from doing what matters.`,
    qs: [
      ['According to the text, how was procrastination traditionally explained?', ['As a result of strong emotions', 'As a sign of laziness', 'As a symptom of perfectionism', 'As a medical condition'], 1, '«was seen simply as a sign of laziness».'],
      ['What does Dr Pychyl believe?', ['Procrastination is caused by poor planning.', 'People delay tasks to avoid unpleasant feelings.', 'Procrastination is a sign of intelligence.', 'Lazy people procrastinate the most.'], 1, '«primarily an emotional problem… they make us feel bad».'],
      ['Why do perfectionists often procrastinate?', ['They have too many tasks.', 'They fear their work will not be good enough.', 'They enjoy working under pressure.', 'They are easily bored.'], 1, '«Afraid that their work will not be good enough».'],
      ['The phrase “prone to” in paragraph 3 is closest in meaning to …', ['likely to experience', 'unable to avoid', 'interested in', 'protected from'], 0, 'prone to = схильний до = likely to experience.'],
      ['What did the Carleton University study find?', ['Students who forgave themselves procrastinated less later.', 'Students who planned carefully got better grades.', 'Most students never procrastinate before exams.', 'Guilt helps students start revising.'], 0, 'Самопрощення → менше прокрастинації перед наступним іспитом.'],
      ['What is the writer’s attitude in the final paragraph?', ['Critical of people who procrastinate', 'Realistic and understanding', 'Worried and pessimistic', 'Amused and ironic'], 1, '«occasional procrastination is perfectly normal» — реалістичне, розуміюче ставлення.'],
    ] },
  { week: 3, title: 'The return of the wolves', text:
`In 1995, after an absence of seventy years, wolves were reintroduced into Yellowstone National Park in the United States. They had been hunted to extinction in the area in the early twentieth century, when they were considered a threat to farm animals. Few people expected that bringing back a small number of wolves would change the entire landscape — but that is exactly what happened.
Without wolves, the population of elk, a type of large deer, had grown enormously. The elk grazed heavily on young trees along the rivers, preventing forests from growing. When the wolves returned, the elk began to avoid certain areas, particularly valleys where they could easily be trapped. As a result, trees such as willow and aspen started to grow again, in some places increasing in height five times within six years.
The effects spread further. Birds returned to the new trees, and beavers, which use the trees to build dams, increased in number. The beaver dams created ponds that became homes for fish, frogs and other species. Even the rivers themselves changed: with more trees holding the soil in place, the banks became more stable and erosion was reduced.
This chain of effects is known as a "trophic cascade". Some scientists, however, warn that the story has been simplified. They argue that other factors, such as changes in climate and the hunting of elk by humans, also played a role. The truth, they say, is probably more complex than the popular version suggests.
Nevertheless, Yellowstone has become one of the most famous examples of how a single species can shape an ecosystem, and it has inspired similar projects in Europe, where wolves are slowly returning to areas they left centuries ago.`,
    qs: [
      ['Why had wolves disappeared from Yellowstone?', ['They had been killed by disease.', 'They had been hunted because they attacked farm animals.', 'They had moved to other parks.', 'They had no food left in the area.'], 1, '«hunted to extinction… considered a threat to farm animals».'],
      ['How did the elk change their behaviour after the wolves returned?', ['They left the park completely.', 'They avoided places where they could be caught.', 'They started eating different plants.', 'They attacked the wolves.'], 1, '«avoid certain areas… where they could easily be trapped».'],
      ['What happened to some trees within six years?', ['They became five times taller.', 'They were eaten by beavers.', 'They died because of the drought.', 'They were cut down by humans.'], 0, '«increasing in height five times within six years».'],
      ['What does “it” refer to in the last paragraph (“it has inspired similar projects”)?', ['Europe', 'Yellowstone', 'The wolf', 'The ecosystem'], 1, 'Yellowstone has become … and it has inspired… → Yellowstone.'],
      ['What do some scientists say about the story?', ['It is completely false.', 'It ignores other possible causes.', 'It proves wolves are dangerous.', 'It should be taught in schools.'], 1, '«other factors… also played a role».'],
      ['What is the main idea of the text?', ['Wolves are a danger to national parks.', 'One species can have wide effects on an ecosystem.', 'Elk are the most important animals in Yellowstone.', 'Europe should stop reintroducing wolves.'], 1, 'Головна думка — trophic cascade: один вид змінює екосистему.'],
    ] },
  { week: 4, title: 'Learning from mistakes', text:
`When the Swedish psychologist Anders Ericsson studied expert musicians in the 1990s, he found something surprising. The best violinists had not simply practised more than their peers; they had practised differently. Instead of repeating pieces they could already play, they focused on the passages they found most difficult, made mistakes, and corrected them. Ericsson called this "deliberate practice".
The idea that mistakes help us learn is not new, but research has made it clearer why this is so. When we make an error and then discover the correct answer, the brain pays special attention. In one experiment, students who tried to answer questions before being taught the material — and usually got them wrong — remembered the correct answers better than students who were simply given the information. Researchers call this the "pretesting effect".
However, not all mistakes are equally useful. A mistake only helps if we receive feedback and understand what went wrong. Making the same error again and again without correction can actually strengthen the wrong habit. This is why good teachers do not simply mark answers as right or wrong but explain the reason.
Emotions also play a part. Students who feel ashamed of their mistakes tend to avoid challenging tasks, which limits their progress. In contrast, those who see mistakes as a normal part of learning are more willing to try difficult problems. Some schools have therefore started to celebrate "favourite mistakes", asking pupils to share an error that taught them something.
None of this means that we should aim to make mistakes. But if we learn to treat them as useful information rather than personal failures, we may find that we improve faster than we expected.`,
    qs: [
      ['What did Ericsson discover about the best violinists?', ['They practised for fewer hours.', 'They concentrated on the most difficult parts.', 'They never made mistakes.', 'They learned from famous teachers.'], 1, '«focused on the passages they found most difficult».'],
      ['What is the “pretesting effect”?', ['Remembering better after trying to answer before learning', 'Getting better grades by studying before a test', 'Forgetting information that is tested too early', 'Feeling nervous before a test'], 0, 'Спроба відповісти до навчання → краще запам’ятовування.'],
      ['According to paragraph 3, when can mistakes be harmful?', ['When they are made in public', 'When they are repeated without correction', 'When teachers explain them', 'When students are tired'], 1, '«again and again without correction can strengthen the wrong habit».'],
      ['The word “deliberate” in paragraph 1 is closest in meaning to …', ['accidental', 'intentional', 'difficult', 'enjoyable'], 1, 'deliberate = intentional (навмисний, цілеспрямований).'],
      ['Why do some schools celebrate “favourite mistakes”?', ['To make lessons more fun', 'To help pupils see errors as part of learning', 'To identify the weakest pupils', 'To reduce the number of tests'], 1, 'Щоб змінити ставлення до помилок як нормальної частини навчання.'],
      ['Which statement best summarises the writer’s view?', ['We should try to make as many mistakes as possible.', 'Mistakes are useful if we learn from them.', 'Only experts can learn from mistakes.', 'Feedback is less important than practice.'], 1, '«None of this means that we should aim to make mistakes. But if we… treat them as useful information».'],
    ] },
  { week: 5, title: 'The secret life of trees', text:
`For most of history, people have seen trees as individuals competing with each other for light and water. But over the past thirty years, scientists have discovered that many trees are far more connected than they appear. Beneath the forest floor lies a vast network of fungi, sometimes called the "wood wide web", which links the roots of different trees.
Through this network, trees can exchange water, sugar and nutrients. Research led by the Canadian ecologist Suzanne Simard showed that large, old trees — which she calls "mother trees" — send resources to younger trees growing in their shade. In one study, seedlings connected to a mother tree were more likely to survive than those that were isolated.
The fungi, of course, are not acting out of kindness. In exchange for helping to move nutrients, they receive sugar from the trees, which they cannot produce themselves. The relationship benefits both sides, which is why it has lasted for millions of years.
Some researchers believe trees can also send warning signals through the network. When a tree is attacked by insects, nearby trees may begin producing chemicals that make their leaves less tasty. However, this area of research is controversial, and some scientists argue that popular books have exaggerated the evidence, describing trees as if they could think or feel.
What is clear is that forests are complex communities rather than collections of separate plants. This has practical consequences. When large old trees are cut down, the network can be seriously damaged, making it harder for the remaining trees to survive. Some forest managers are now changing their methods, leaving older trees standing to help the forest recover.`,
    qs: [
      ['What is the “wood wide web”?', ['A website about forests', 'An underground network of fungi', 'A system of rivers in a forest', 'A group of scientists'], 1, '«a vast network of fungi… links the roots».'],
      ['What did Suzanne Simard’s research show?', ['Old trees compete with young trees.', 'Old trees help young trees nearby.', 'Young trees grow better alone.', 'Fungi damage tree roots.'], 1, 'Mother trees send resources to younger trees.'],
      ['Why do the fungi take part in the network?', ['They want to protect the forest.', 'They get sugar from the trees.', 'They need light from the trees.', 'They are controlled by the trees.'], 1, '«they receive sugar from the trees».'],
      ['The word “controversial” in paragraph 4 is closest in meaning to …', ['widely accepted', 'causing disagreement', 'very expensive', 'completely new'], 1, 'controversial = викликає суперечки.'],
      ['What criticism is mentioned in paragraph 4?', ['Some books describe trees as if they had human qualities.', 'Scientists have not studied insects enough.', 'Fungi are more important than trees.', 'The research has been too expensive.'], 0, '«describing trees as if they could think or feel».'],
      ['What practical change does the last paragraph mention?', ['Planting more young trees', 'Leaving old trees in place', 'Removing fungi from forests', 'Cutting down sick trees'], 1, '«leaving older trees standing».'],
    ] },
  { week: 6, title: 'The power of boredom', text:
`Few people enjoy being bored. In one well-known experiment at the University of Virginia, participants were left alone in a room for fifteen minutes with nothing to do except press a button that gave them a mild electric shock. Surprisingly, around two-thirds of the men and a quarter of the women chose to shock themselves rather than simply sit and think.
Today, it has never been easier to escape boredom. With a smartphone in our pocket, we can fill every spare minute — on the bus, in a queue, even while walking. Yet some psychologists argue that this constant stimulation comes at a cost.
Boredom, they suggest, is not merely an unpleasant feeling but a useful signal. It tells us that what we are doing is not satisfying and encourages us to look for something more meaningful. In a study by Dr Sandi Mann, participants who first completed a boring task — copying numbers from a phone book — later came up with more creative ideas than those who had not been bored. When the mind has nothing to focus on, it starts to wander, and this "daydreaming" can lead to unexpected connections.
That is not to say that all boredom is good. Chronic boredom, which lasts for long periods, is linked to depression, overeating and risky behaviour. The difference seems to lie in what we do with the feeling. If we treat boredom as a prompt to reflect or try something new, it can be productive. If we simply try to escape it, it can become harmful.
Some experts therefore recommend building small periods of "unplugged" time into our day — a walk without headphones, for instance, or a few minutes sitting quietly. It may feel uncomfortable at first, but it could be one of the simplest ways to boost creativity.`,
    qs: [
      ['What did the University of Virginia experiment show?', ['Most people enjoy being alone.', 'Many people preferred an electric shock to doing nothing.', 'Women were more easily bored than men.', 'People think more clearly in silence.'], 1, 'Дві третини чоловіків і чверть жінок обрали удар струмом.'],
      ['According to some psychologists, what is the cost of constant stimulation?', ['We lose the benefits of boredom.', 'Our phones become less useful.', 'We spend too much money.', 'We sleep less at night.'], 0, 'Логіка тексту: boredom — корисний сигнал, який ми втрачаємо.'],
      ['What happened in Dr Mann’s study?', ['Bored participants were more creative afterwards.', 'Participants refused to copy numbers.', 'Daydreaming made people less productive.', 'Participants preferred using phones.'], 0, 'Після нудного завдання — більш креативні ідеї.'],
      ['What is “chronic boredom” linked to?', ['Better creativity', 'Health and behaviour problems', 'Higher intelligence', 'Success at work'], 1, 'depression, overeating, risky behaviour.'],
      ['What does “it” refer to in “it can become harmful” (paragraph 4)?', ['the feeling of boredom', 'a new activity', 'reflection', 'creativity'], 0, 'If we simply try to escape it (boredom), it can become harmful.'],
      ['What is the main purpose of the text?', ['To warn people against using smartphones', 'To show that boredom can have positive effects', 'To describe a famous experiment', 'To explain the causes of depression'], 1, 'Головна думка — нудьга може бути корисною.'],
    ] },
  { week: 7, title: 'The invention that changed sport', text:
`In the early days of tennis, matches could last for hours. Players served and returned the ball until someone made a mistake, and there was no limit to the number of games in a set. One famous match at Wimbledon in 2010 lasted more than eleven hours over three days. Although such records are now part of the sport's history, many changes over the past century have been designed to make games shorter, fairer and more exciting for spectators.
One of the most significant innovations is video technology. Electronic line-calling systems, which use high-speed cameras to track the ball, were introduced in professional tennis in 2006. Before then, players often argued with umpires about whether a ball had been in or out, sometimes losing their temper completely. The new system, known as "Hawk-Eye", reduced these disputes dramatically and quickly became popular with fans, who enjoyed watching the replays on giant screens.
Football was slower to adopt similar technology. Goal-line technology was introduced at the 2014 World Cup, and the Video Assistant Referee, or VAR, followed in 2018. Unlike Hawk-Eye, however, VAR has been far more controversial. Critics complain that it interrupts the flow of the game and that decisions can take several minutes, leaving players and fans confused. Others point out that many decisions, such as whether a foul was serious enough for a red card, still depend on human judgement.
Supporters argue that the technology has made football fairer, and statistics suggest that the number of incorrect decisions has fallen significantly. The debate is likely to continue, but few people expect the sport to return to the days before video.`,
    qs: [
      ['What is the main point of paragraph 1?', ['Tennis matches are now longer than ever.', 'Many changes have aimed to make sport shorter and fairer.', 'Wimbledon is the oldest tennis tournament.', 'Players used to be more patient.'], 1, 'Останнє речення абзацу — головна думка.'],
      ['What problem did Hawk-Eye solve?', ['Matches being too long', 'Arguments about line calls', 'Fans not being able to see the ball', 'Umpires being too expensive'], 1, 'Суперечки щодо in/out.'],
      ['How did fans react to Hawk-Eye?', ['They found it confusing.', 'They liked watching the replays.', 'They thought it was unfair.', 'They did not notice it.'], 1, '«enjoyed watching the replays».'],
      ['The phrase “losing their temper” in paragraph 2 is closest in meaning to …', ['getting very angry', 'losing the match', 'becoming tired', 'forgetting the rules'], 0, 'lose one’s temper = розлютитися.'],
      ['What is one criticism of VAR?', ['It is too cheap.', 'It slows down the game.', 'It is only used in tennis.', 'It replaces referees completely.'], 1, '«interrupts the flow… decisions can take several minutes».'],
      ['What does the writer suggest about the future?', ['Video technology will probably stay.', 'Football will stop using VAR.', 'Tennis will return to longer matches.', 'Referees will no longer be needed.'], 0, '«few people expect the sport to return to the days before video».'],
    ] },
  { week: 8, title: 'Do we still need handwriting?', text:
`In many schools around the world, children now spend more time typing on keyboards than writing by hand. Some countries, including Finland, have even reduced the amount of time spent teaching joined-up handwriting, arguing that typing is a more useful skill in the modern world. But is handwriting really becoming obsolete?
A growing body of research suggests that writing by hand may offer benefits that typing cannot. In a study at Princeton University, students who took notes by hand during lectures remembered the content better than those who typed on laptops. The researchers believe this is because handwriting is slower, forcing students to summarise and process information rather than simply copying everything word for word.
Brain scans have also shown that handwriting activates areas of the brain linked to memory and learning more strongly than typing does. For young children, forming letters by hand appears to help them recognise those letters more quickly when reading.
Not everyone is convinced, however. Critics point out that many of the studies are small, and that typing allows students to produce longer and more organised texts. For children with conditions such as dyslexia, keyboards can be a valuable tool that makes writing less frustrating. Moreover, in most workplaces, handwriting is rarely used except for short notes.
Perhaps the answer is not to choose one skill over the other. Many educators now recommend a balanced approach: teaching children to write by hand in the early years, when it supports reading and memory, while also making sure they become confident typists. After all, the goal of education is not to preserve old habits for their own sake but to prepare students for the world they will actually live in.`,
    qs: [
      ['Why have some countries reduced handwriting lessons?', ['Handwriting is too difficult for children.', 'Typing is seen as more useful today.', 'Teachers do not have enough time.', 'Parents asked for more computer lessons.'], 1, '«typing is a more useful skill in the modern world».'],
      ['What did the Princeton study find?', ['Students who typed wrote longer notes and remembered more.', 'Handwritten notes led to better memory of the lectures.', 'Students preferred laptops to paper.', 'Typing was slower than handwriting.'], 1, 'Хто писав від руки, запам’ятав краще.'],
      ['Why, according to the researchers, is handwriting helpful?', ['It is faster than typing.', 'It forces students to process information.', 'It is more enjoyable.', 'It produces neater notes.'], 1, '«forcing students to summarise and process information».'],
      ['The word “obsolete” in paragraph 1 is closest in meaning to …', ['difficult', 'outdated', 'popular', 'expensive'], 1, 'obsolete = outdated (застарілий).'],
      ['Which argument do critics make?', ['Handwriting damages children’s eyesight.', 'Keyboards can help students with dyslexia.', 'Brain scans are always inaccurate.', 'Typing should be taught before reading.'], 1, '«For children with conditions such as dyslexia, keyboards can be a valuable tool».'],
      ['What is the writer’s conclusion?', ['Handwriting should no longer be taught.', 'Typing is harmful for young children.', 'Both skills should be taught in a balanced way.', 'Schools should return to traditional methods only.'], 2, '«a balanced approach».'],
    ] },
]

/** The first short texts (notices, emails): retired — the real test uses expository paragraphs (shortTexts.ts).
    Kept only so that her old answers still open with the right question. */
export const RETIRED_SHORT_ITEMS: McqItem[] = SHORT.map((t, i): McqItem => ({
  id: `st-${String(i + 1).padStart(2, '0')}`, type: 'en_short_texts', week: t.week,
  stem: t.q[0], options: t.q[1], answer: t.q[2], explain: t.q[3], passage: { title: t.title, text: t.text },
}))

export const ENGLISH_READING_ITEMS: McqItem[] = [
  ...SHORT_SC.map((x) => toItem(x)),
  ...LONG.flatMap((t, ti) => {
    const set = `lt-${String(ti + 1).padStart(2, '0')}`
    const passage = { title: t.title, text: t.text }
    return t.qs.map(([stem, options, answer, explain], qi): McqItem => ({
      id: `${set}-${qi + 1}`, type: 'en_long_text', week: t.week, set, stem, options, answer, explain, passage,
    }))
  }),
]
