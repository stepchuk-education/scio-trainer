/* Layer 0 · the language of the test itself: instructions, question stems, options, GAP logic and maths.
   One line per word:
   en | pos | level | tests (e = English, g = GAP, eg = both) | topic | ua | example | collocations (;) | don't confuse | synonyms (;) | antonyms (;)
   Levels follow CEFR-J for A1–B2 and the teacher's judgement for C1/C2. Examples are original. */

export const LAYER0 = `
infer | v | B2 | eg | q | робити висновок (з того, що прочитав) | What can be inferred from the second paragraph? | infer sth from sth; it can be inferred that | imply — натякати (це робить автор, а infer — читач) | deduce; conclude |
imply | v | B2 | eg | q | натякати, мати на увазі (не кажучи прямо) | The author implies that the plan will fail. | strongly imply; imply that | infer — робити висновок (читач) | suggest; hint | state
according to | phr | B1 | eg | q | згідно з, за словами | According to the text, most visitors arrive in summer. | according to the author; according to the study | accordingly — відповідно (тому) | |
solely | adv | B2 | eg | q | виключно, лише | The decision was based solely on cost. | solely responsible; solely on | slowly — повільно | only; exclusively | partly
primarily | adv | B2 | eg | q | переважно, насамперед | The text is primarily about sleep, not diet. | primarily concerned with; primarily because | primitively — примітивно | mainly; chiefly |
mainly | adv | B1 | eg | q | головним чином | The article mainly describes the risks. | mainly because; mainly due to | | mostly; largely |
purpose | n | B1 | eg | q | мета | What is the main purpose of the email? | the purpose of; serve a purpose; on purpose (навмисно) | | aim; goal |
attitude | n | B1 | eg | q | ставлення | What is the author’s attitude towards social media? | attitude to/towards; a positive attitude | altitude — висота над рівнем моря | stance; view |
tone | n | B2 | eg | q | тон, настрій тексту | The tone of the letter is apologetic. | the tone of; a critical tone | tune — мелодія | mood; manner |
critical | adj | B2 | eg | q | критичний; вирішальний | The author is critical of the new law. | critical of; critically important | crucial — вирішальний (лише це значення) | disapproving | approving
sceptical | adj | B2 | eg | q | скептичний, недовірливий | Scientists remain sceptical about the claim. | sceptical about/of | septic — інфікований | doubtful | convinced
approve | v | B1 | eg | q | схвалювати; затверджувати | The parents did not approve of the trip. | approve of sb/sth; approve a plan | prove — доводити | endorse | disapprove
statement | n | B1 | eg | q | твердження | Which statement is true according to the text? | make a statement; the following statement | | claim |
claim | n/v | B2 | eg | q | твердження; стверджувати (без доказів) | The company claims its product is safe. | make a claim; claim that; claim responsibility | complain — скаржитися | assert | deny
assumption | n | B2 | g | q | припущення (те, що приймають без доказу) | The argument rests on the assumption that prices will fall. | make an assumption; based on the assumption | | presumption |
assume | v | B2 | eg | q | припускати, вважати за даність | Do not assume that all numbers are whole. | assume that; it is assumed | resume — продовжувати | presume; suppose |
contradict | v | B2 | eg | q | суперечити | The second study contradicts the first one. | contradict oneself; contradict the claim | contrast — порівнювати | conflict with | confirm
consistent | adj | B2 | eg | q | узгоджений, послідовний | The results are consistent with the theory. | consistent with; consistent results | constant — постійний | compatible | inconsistent
valid | adj | B2 | g | q | обґрунтований, чинний | Is the conclusion valid? | a valid argument; a valid ticket | | sound; well-founded | invalid
conclusion | n | B1 | eg | q | висновок | Which conclusion is best supported by the text? | reach/draw a conclusion; jump to conclusions | | inference | premise
support | v | B1 | eg | q | підтверджувати; підтримувати | The data support the researcher’s view. | support a claim; strongly supported | | back up; confirm | undermine
weaken | v | B2 | g | q | послаблювати | Which fact most weakens the argument? | weaken an argument; weaken the claim | | undermine | strengthen
strengthen | v | B2 | g | q | посилювати | New evidence strengthens the theory. | strengthen an argument; strengthen ties | | reinforce | weaken
undermine | v | C1 | eg | q | підривати, послаблювати | Rumours can undermine trust in science. | undermine confidence; undermine efforts | underline — підкреслювати | weaken; erode | strengthen
evidence | n | B1 | eg | q | докази (незлічувальне) | There is no evidence that the drug works. | evidence of/for; strong evidence | evident — очевидний (прикм.) | proof |
suggest | v | B1 | eg | q | вказувати на; пропонувати | The results suggest a link between sleep and memory. | suggest that; research suggests | | indicate |
indicate | v | B2 | eg | q | вказувати, свідчити | The graph indicates a steady rise. | indicate that; clearly indicate | | show; signal |
mention | v | B1 | eg | q | згадувати | Which problem is not mentioned in the text? | mention sth; not to mention | | refer to | omit
refer to | v | B1 | eg | q | посилатися на, стосуватися | What does “it” in line 5 refer to? | refer to sth; be referred to as | | relate to |
relevant | adj | B2 | eg | q | доречний, стосується справи | Which information is not relevant to the question? | relevant to; highly relevant | revelant — такого слова немає | pertinent | irrelevant
irrelevant | adj | B2 | eg | q | що не стосується справи | The detail about the weather is irrelevant. | irrelevant to; largely irrelevant | | unrelated | relevant
summarize | v | B1 | eg | q | підсумовувати | Which sentence best summarizes the text? | summarize briefly; to summarize | | sum up |
paraphrase | n/v | C1 | e | q | переказ іншими словами | The right option is often a paraphrase of the text. | a close paraphrase | | rewording |
omit | v | B2 | eg | q | пропускати, опускати | A sentence has been omitted from the text. | omit sth from; omitted words | emit — випромінювати | leave out | include
gap | n | B1 | eg | q | пропуск; розрив | Choose the word that best fits the gap. | fill the gap; a gap in | | blank |
fit | v | B1 | eg | q | підходити (за змістом, формою) | Which option fits the gap best? | fit the context; fit in | feet — ноги | suit; match |
complete | v | B1 | eg | q | доповнювати, завершувати | Choose the best way to complete the sentence. | complete a sentence; completely | compete — змагатися | finish |
appropriate | adj | B2 | eg | q | доречний, відповідний | Choose the most appropriate answer. | appropriate for/to; appropriately | | suitable | inappropriate
likely | adj | B1 | eg | q | ймовірний | What is most likely to happen next? | be likely to do; highly likely | alike — схожий | probable | unlikely
unlikely | adj | B1 | eg | q | малоймовірний | It is unlikely that prices will fall. | highly unlikely; unlikely to | | improbable | likely
necessarily | adv | B2 | eg | q | обов’язково, неодмінно | A rich person is not necessarily happy. | not necessarily | | inevitably |
certainty | n | B2 | eg | q | впевненість, певність | We can say with certainty that it was Monday. | with certainty; a certainty | | sureness | uncertainty
determine | v | B2 | g | q | визначати, встановлювати | The answer cannot be determined from the data. | cannot be determined; determine whether | | establish |
sufficient | adj | B2 | eg | q | достатній | Is statement (1) sufficient to answer the question? | sufficient to; sufficient for | efficient — ефективний | enough; adequate | insufficient
insufficient | adj | B2 | eg | q | недостатній | The information is insufficient. | insufficient evidence; insufficient for | inefficient — неефективний | inadequate | sufficient
respectively | adv | C1 | eg | q | відповідно (у тому ж порядку) | Anna and Tom are 12 and 15, respectively. | | respectfully — шанобливо | |
approximately | adv | B2 | eg | q | приблизно | The trip takes approximately two hours. | approximately equal; approximately half | | roughly; about | exactly
exceed | v | B2 | eg | q | перевищувати | Costs must not exceed the budget. | exceed the limit; exceed expectations | excel — відзначатися | surpass |
except | prep | B1 | eg | q | крім, за винятком | All of the following are true except one. | except for; except that | accept — приймати | apart from; but |
unless | conj | B1 | eg | q | якщо не | You will not pass unless you practise. | unless otherwise stated | | if not |
whereas | conj | B2 | eg | q | тоді як, а | Cats sleep a lot, whereas dogs need walks. | | | while |
nevertheless | adv | B2 | eg | q | проте, тим не менш | It was raining; nevertheless, we went out. | | nonetheless — те саме | however; still |
therefore | adv | B1 | eg | q | тому, отже | The road was closed; therefore, we were late. | | | thus; hence |
thus | adv | B2 | eg | q | таким чином, отже | Prices fell, thus sales increased. | thus far | | therefore; hence |
hence | adv | C1 | eg | q | отже, звідси | The road is icy, hence the delays. | | | thus; therefore |
moreover | adv | B2 | eg | q | крім того | The plan is cheap; moreover, it is fast. | | | furthermore; besides |
consequently | adv | B2 | eg | q | внаслідок цього | He missed the bus and consequently was late. | | | as a result |
regardless | adv | B2 | eg | q | незважаючи на | Anyone can join, regardless of age. | regardless of | | irrespective of |
despite | prep | B1 | eg | q | незважаючи на (+ іменник або -ing) | Despite the rain, the match went on. | despite the fact that; despite being | although — після нього ціле речення | in spite of |
given that | conj | B2 | eg | q | з огляду на те, що | Given that it is late, let’s stop. | | | considering that |
provided that | conj | B2 | eg | q | за умови, що | You can go, provided that you finish first. | | | as long as |
either … or | conj | B1 | g | q | або … або | Either the meeting is on Monday or on Tuesday. | | | | neither … nor
neither … nor | conj | B1 | g | q | ні … ні | Neither Jan nor Eva owns a car. | | | | either … or
at least | phr | A2 | g | q | щонайменше (межа входить) | Pupils with at least 25 points pass. | | at most — щонайбільше | no fewer than | at most
at most | phr | B1 | g | q | щонайбільше (межа входить) | The lift holds at most eight people. | | | no more than | at least
analogy | n | B2 | g | q | аналогія | Choose the pair with the same analogy. | draw an analogy; by analogy | | parallel |
synonym | n | B2 | g | q | синонім | Find a synonym for the underlined word. | a close synonym | | | antonym
antonym | n | B2 | g | q | антонім | Find an antonym for the underlined word. | | | opposite | synonym
underlined | adj | B1 | g | q | підкреслений | Replace the underlined word. | | | |
odd | adj | B2 | g | q | зайвий, дивний; непарний (про число) | Which part of the text is odd? | odd one out; odd number (непарне) | old — старий | strange; unusual | even (парний)
correspond | v | B2 | eg | q | відповідати (чомусь) | Which graph corresponds to the table? | correspond to/with | | match |
proportion | n | B2 | g | q | частка, пропорція | What proportion of pupils walk to school? | in proportion to; a large proportion | portion — порція | share; ratio |
ratio | n | C1 | g | q | співвідношення | The ratio of boys to girls is 2:3. | in the ratio of | | proportion |
average | n/adj | A2 | g | q | середнє (значення) | The average of 4, 6 and 8 is 6. | on average; above average | | mean |
percentage | n | B1 | g | q | відсоток | What percentage of the budget goes to rent? | a high percentage; percentage points | | |
twice | adv | A2 | g | q | двічі; удвічі | Tom is twice as old as Eva. | twice as … as; twice a week | | double | half
consecutive | adj | C1 | g | q | послідовні (один за одним) | Find three consecutive numbers that add up to 30. | consecutive days | | successive |
integer | n | C1 | g | q | ціле число | x is a positive integer. | positive integer; negative integer | | whole number | fraction
digit | n | B2 | g | q | цифра | 2024 is a four-digit number. | the last digit; two-digit | | numeral |
divisible | adj | C1 | g | q | подільний | 12 is divisible by 3. | divisible by | | |
remainder | n | B2 | g | q | остача; решта | 17 divided by 5 leaves a remainder of 2. | the remainder | reminder — нагадування | rest |
perimeter | n | B2 | g | q | периметр | The perimeter of the square is 20 cm. | | parameter — параметр | |
area | n | A2 | g | q | площа; район | The area of the room is 12 m². | surface area | | |
vertex | n | C1 | g | q | вершина (кута, фігури) | A triangle has three vertices. | | vortex — вихор | corner |
axis | n | B2 | g | q | вісь (графіка) | Time is shown on the horizontal axis. | the x-axis; the vertical axis | | |
equation | n | B2 | g | q | рівняння | Which equation describes the situation? | solve an equation | equator — екватор | |
expression | n | B2 | g | q | вираз (у математиці); вираз обличчя | Simplify the expression 3(x + 2). | | | |
value | n | B1 | g | q | значення; цінність | Find the value of x. | the highest value; of great value | | |
quantity | n | B1 | g | q | величина, кількість | Compare quantity A with quantity B. | in large quantities | quality — якість | amount |
increase | n/v | B1 | g | q | зростання; зростати | Sales increased by 20%. | increase by (на); increase to (до) | | rise; growth | decrease
decrease | n/v | B2 | g | q | зменшення; зменшуватися | The price decreased from 50 to 40. | decrease by; a sharp decrease | | fall; decline | increase
decline | n/v | B2 | eg | q | спад; зменшуватися; відмовлятися | The number of bees is in decline. | in decline; decline an offer | | fall; drop | rise
argue | v | B2 | eg | q | стверджувати, доводити; сперечатися | The author argues that cities need more trees. | argue that; argue for/against | | claim; maintain | 
argument | n | B1 | eg | q | аргумент, міркування; суперечка | The argument is based on one survey. | a strong argument; an argument for | | reasoning | 
emphasize | v | B2 | eg | q | наголошувати | The speaker emphasizes the need for sleep. | emphasize the importance of | | stress; highlight | play down
highlight | v | B2 | eg | q | виділяти, підкреслювати | The report highlights three risks. | highlight a problem | | emphasize | 
illustrate | v | B2 | eg | q | ілюструвати, показувати на прикладі | The example illustrates how memory works. | illustrate a point | | demonstrate | 
contrary to | prep | B2 | eg | q | всупереч, на противагу | Contrary to popular belief, bats are not blind. | contrary to expectations | | unlike | in line with
in contrast | phr | B2 | eg | q | на противагу, натомість | In contrast, the second group improved. | in contrast to/with | | by contrast | similarly
similarly | adv | B2 | eg | q | так само, аналогічно | Similarly, birds use the sun to navigate. | | | likewise | in contrast
due to | prep | B1 | eg | q | через, внаслідок (+ іменник) | The flight was cancelled due to fog. | due to the fact that | | owing to; because of | 
owing to | prep | B2 | eg | q | через, завдяки (+ іменник) | Owing to the strike, schools closed. | | | due to | 
result in | v | B1 | eg | q | призводити до (результат) | Stress can result in poor sleep. | | result from — бути наслідком (навпаки!) | lead to; cause | 
result from | v | B2 | eg | q | бути наслідком чогось | Poor sleep can result from stress. | | result in — призводити до | stem from | 
lead to | v | B1 | eg | q | призводити до | Higher taxes led to protests. | | | result in; cause | 
context | n | B2 | eg | q | контекст | Guess the meaning of the word from the context. | in this context; out of context | contest — конкурс | | 
closest in meaning | phr | B2 | e | q | найближче за значенням | Which word is closest in meaning to “thorough”? | | | | 
passage | n | B2 | eg | q | уривок тексту; прохід | Read the passage and answer the questions. | the following passage | | extract | 
extract | n/v | B2 | e | q | уривок; видобувати | You will hear five extracts. | an extract from | | excerpt | 
feature | n/v | B2 | eg | q | особливість; містити як головне | Which feature of the city is not mentioned? | a key feature; feature in | | characteristic | 
`
