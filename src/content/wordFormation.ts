/**
 * Word formation (Scio English Q53–60 format): form a word from the one in CAPITALS.
 * All sentences are original. `answers` — every accepted form (first = main).
 * `affix` — the affix used (for the constructor game); null for irregular forms.
 * IDs are permanent: progress is stored against them.
 */
export interface WfItem {
  id: string
  week: number
  group: WfGroup
  sentence: string // use ___ for the gap
  base: string
  answers: string[]
  affix: string | null
  explain: string // Ukrainian
}

export type WfGroup = 'noun' | 'adj' | 'neg'

export const WF_GROUPS: Record<WfGroup, { week: number; en: string; ua: string; affixes: string[] }> = {
  noun: { week: 1, en: 'Noun suffixes', ua: 'Суфікси іменників', affixes: ['-tion', '-sion', '-ation', '-ment', '-ness', '-ity', '-ance', '-ence'] },
  adj: { week: 2, en: 'Adjective suffixes', ua: 'Суфікси прикметників', affixes: ['-ive', '-ous', '-able', '-ible', '-al', '-ful', '-less'] },
  neg: { week: 3, en: 'Negative prefixes', ua: 'Заперечні префікси', affixes: ['un-', 'in-', 'im-', 'il-', 'ir-', 'dis-', 'mis-'] },
}

type Row = [string, string, string[], string | null, string]
const make = (group: WfGroup, prefix: string, rows: Row[]): WfItem[] =>
  rows.map(([sentence, base, answers, affix, explain], i) => ({
    id: `${prefix}-${String(i + 1).padStart(2, '0')}`,
    week: WF_GROUPS[group].week,
    group, sentence, base, answers, affix, explain,
  }))

// ---------- Week 1 · Noun suffixes ----------
const NOUN: Row[] = [
  ['Regular ___ of the patients showed that the treatment was working.', 'OBSERVE', ['observation'], '-ation', 'Дієслово → іменник: observe → observation. Кінцева -e випадає, додаємо -ation.'],
  ['You need written ___ from your parents to join the school trip.', 'PERMIT', ['permission'], '-sion', 'permit → permission: t змінюється на ss + -ion. Порівняй: admit → admission.'],
  ['After months of difficult ___, the two companies finally signed the deal.', 'NEGOTIATE', ['negotiations', 'negotiation'], '-tion', 'negotiate → negotiation: -ate → -ation. Тут підходить і множина negotiations.'],
  ['The factory was fined for the ___ of toxic gases into the air.', 'EMIT', ['emission', 'emissions'], '-sion', 'emit → emission (t → ss + -ion), як permit → permission.'],
  ['There is a clear ___ between being alone and feeling lonely.', 'DISTINCT', ['distinction'], '-tion', 'Прикметник distinct → іменник distinction («відмінність»). Після «a clear ___ between» потрібен іменник.'],
  ['She gave a short ___ of the main findings at the start of the meeting.', 'EXPLAIN', ['explanation'], '-ation', 'Пастка в написанні: explain → explanation (i зникає!).'],
  ['The ___ of the hospital was delayed because of a lack of funding.', 'EXPAND', ['expansion'], '-sion', 'expand → expansion: d → s + -ion. Так само extend → extension.'],
  ['Students were asked to write a ___ of the novel’s main character.', 'DESCRIBE', ['description'], '-tion', 'describe → description: b → p + -tion. Таке саме: prescribe → prescription.'],
  ['The ___ of plastic bags has fallen since shops started charging for them.', 'CONSUME', ['consumption'], '-tion', 'consume → consumption: додається p! Так само assume → assumption.'],
  ['His sudden ___ to quit his job shocked the whole family.', 'DECIDE', ['decision'], '-sion', 'decide → decision: -de → -sion. Так само: divide → division, conclude → conclusion.'],
  ['The ___ of the new bridge took almost three years.', 'CONSTRUCT', ['construction'], '-tion', 'construct → construction: дієслово на -ct просто отримує -ion.'],
  ['The teacher’s ___ of our essays was fair and detailed.', 'ASSESS', ['assessment'], '-ment', 'assess → assessment: -ment додається до дієслова без змін.'],
  ['Winning the scholarship gave her a real sense of ___.', 'ACHIEVE', ['achievement'], '-ment', 'achieve → achievement: -e не випадає перед -ment.'],
  ['Getting into university was the ___ of a lifelong dream.', 'FULFIL', ['fulfilment', 'fulfillment'], '-ment', 'fulfil → fulfilment (British). Американське fulfillment теж правильне.'],
  ['There has been a significant ___ in air quality since the new law.', 'IMPROVE', ['improvement'], '-ment', 'improve → improvement. Сигнал: артикль «a significant ___» → потрібен іменник.'],
  ['The government announced a huge ___ in renewable energy.', 'INVEST', ['investment'], '-ment', 'invest → investment.'],
  ['To everyone’s ___, the old plane landed safely.', 'AMAZE', ['amazement'], '-ment', 'amaze → amazement. Стала фраза: to everyone’s amazement / surprise / relief.'],
  ['There was strong ___ between the two scientists about the results.', 'DISAGREE', ['disagreement'], '-ment', 'disagree → disagreement (префікс dis- уже є в слові).'],
  ['The ___ for the job include three years of experience.', 'REQUIRE', ['requirements'], '-ment', 'require → requirement. Дієслово include без -s → підмет у множині: requirements.'],
  ['Her ___ in front of such a large audience impressed the judges.', 'BOLD', ['boldness'], '-ness', 'Прикметник bold → іменник boldness («сміливість»).'],
  ['He apologised for his ___ and promised to be more careful in future.', 'CARELESS', ['carelessness'], '-ness', 'careless → carelessness: -ness додається навіть після -less.'],
  ['Despite her ___, she managed to finish the marathon.', 'TIRED', ['tiredness'], '-ness', 'tired → tiredness. Після despite + her потрібен іменник.'],
  ['The ___ of the streets at night made her feel nervous.', 'DARK', ['darkness'], '-ness', 'dark → darkness.'],
  ['Many researchers argue that true ___ has little to do with money.', 'HAPPY', ['happiness'], '-ness', 'happy → happiness: y → i перед суфіксом.'],
  ['The ___ of the old castle attracts thousands of tourists every year.', 'UNIQUE', ['uniqueness'], '-ness', 'unique → uniqueness: -e лишається.'],
  ['The ___ of the knife made it dangerous for small children.', 'SHARP', ['sharpness'], '-ness', 'sharp → sharpness. (Порівняй дієслово: sharpen.)'],
  ['The ___ of the design made it popular with young people.', 'SIMPLE', ['simplicity'], '-ity', 'simple → simplicity: -le → -licity. Не «simpleness»!'],
  ['The university is proud of the ___ of its students, who come from over 80 countries.', 'DIVERSE', ['diversity'], '-ity', 'diverse → diversity: -e випадає перед -ity.'],
  ['Employers value ___ — the ability to do many different tasks well.', 'VERSATILE', ['versatility'], '-ity', 'versatile → versatility.'],
  ['There is a high ___ that it will rain tomorrow.', 'PROBABLE', ['probability'], '-ity', '-able → -ability: probable → probability.'],
  ['The ___ of the job means she can work from home two days a week.', 'FLEXIBLE', ['flexibility'], '-ity', '-ible → -ibility: flexible → flexibility.'],
  ['Many young people struggle with the ___ of adult life.', 'RESPONSIBLE', ['responsibilities', 'responsibility'], '-ity', 'responsible → responsibility (-ible → -ibility). Тут можна і в множині.'],
  ['Scientists questioned the ___ of the results because the sample was small.', 'RELY', ['reliability'], '-ity', 'rely → reliable → reliability: два кроки, y → i.'],
  ['The two sisters bear a strong ___ to their grandmother.', 'RESEMBLE', ['resemblance'], '-ance', 'resemble → resemblance. Стала фраза: bear a resemblance to.'],
  ['It was a great ___ to finally hear that everyone was safe.', 'RELIEVE', ['relief'], null, 'Без суфікса! relieve → relief (v → f). Як believe → belief, prove → proof.'],
  ['Her open ___ of the rules got her into trouble with the head teacher.', 'DEFY', ['defiance'], '-ance', 'defy → defiance: y → i + -ance.'],
  ['Regular ___ at lectures is required to pass the course.', 'ATTEND', ['attendance'], '-ance', 'attend → attendance (відвідування). Не плутай з attention (увага).'],
  ['There is no ___ that the new drug causes serious side effects.', 'EVIDENT', ['evidence'], '-ence', '-ent → -ence: evident → evidence.'],
  ['She spoke with great ___ about her plans for the future.', 'CONFIDENT', ['confidence'], '-ence', '-ent → -ence: confident → confidence.'],
  ['The ___ between the two words is small, so many students confuse them.', 'DIFFER', ['difference'], '-ence', 'differ → different → difference.'],
  ['His ___ to change made the project much harder.', 'RESIST', ['resistance'], '-ance', 'resist → resistance.'],
  ['The ___ of the main actor was praised by every critic.', 'PERFORM', ['performance'], '-ance', 'perform → performance.'],
]

// ---------- Week 2 · Adjective suffixes ----------
const ADJ: Row[] = [
  ['Her speech was so ___ that everyone agreed to help.', 'PERSUADE', ['persuasive'], '-ive', 'persuade → persuasive: d → s + -ive. Так само: decide → decisive.'],
  ['Eating too much sugar can have ___ effects on your health.', 'HARM', ['harmful'], '-ful', 'harm → harmful («шкідливий»). Протилежне — harmless.'],
  ['The performance was ___ — not a single mistake.', 'FLAW', ['flawless'], '-less', 'flaw (вада) → flawless (без вад, бездоганний).'],
  ['Students who spend ___ amounts of time online often sleep badly.', 'EXCESS', ['excessive'], '-ive', 'excess → excessive («надмірний»).'],
  ['We need a ___ car for such a long journey.', 'RELY', ['reliable'], '-able', 'rely → reliable: y → i + -able.'],
  ['The last week before exams was really ___ for everyone.', 'STRESS', ['stressful'], '-ful', 'stress → stressful. (stressed — про людину: I am stressed.)'],
  ['She felt ___ about her first day at the new school.', 'ANXIETY', ['anxious'], '-ous', 'Пастка: anxiety → anxious (не «anxietous»).'],
  ['Climbing without ropes is extremely ___.', 'DANGER', ['dangerous'], '-ous', 'danger → dangerous.'],
  ['The museum has an ___ collection of old maps.', 'IMPRESS', ['impressive'], '-ive', 'impress → impressive. Сигнал: «an ___ collection» → прикметник.'],
  ['The new rules are ___ to all students without exception.', 'APPLY', ['applicable'], '-able', 'apply → applicable: y → ic + -able.'],
  ['The old house had a ___ atmosphere that frightened the children.', 'MYSTERY', ['mysterious'], '-ous', 'mystery → mysterious: y → i + -ous.'],
  ['The film is based on a ___ event that happened in 1912.', 'HISTORY', ['historical', 'historic'], '-al', 'history → historical (пов’язаний з історією). historic (історично важливий) теж підходить.'],
  ['He is very ___ and always wants to try new things.', 'ADVENTURE', ['adventurous'], '-ous', 'adventure → adventurous: -e випадає.'],
  ['The documentary showed the ___ effects of plastic on sea life.', 'DESTROY', ['destructive'], '-ive', 'Пастка: destroy → destructive (основа destruct-).'],
  ['Thank you for the advice — it was really ___.', 'USE', ['useful'], '-ful', 'use → useful (корисний).'],
  ['The old map was completely ___ — we got lost twice.', 'USE', ['useless'], '-less', 'use → useless (марний). Сенс речення негативний → -less.'],
  ['The handwriting was so small that it was hardly ___.', 'READ', ['readable'], '-able', 'read → readable (той, що можна прочитати).'],
  ['Teenagers can be very ___ about their appearance.', 'SENSE', ['sensitive'], '-ive', 'sense → sensitive (чутливий). Не плутай з sensible (розсудливий).'],
  ['The company hopes to become more ___ by cutting costs.', 'PROFIT', ['profitable'], '-able', 'profit → profitable (прибутковий).'],
  ['This year’s results are ___ to last year’s.', 'COMPARE', ['comparable'], '-able', 'compare → comparable: -e випадає.'],
  ['We need a more ___ approach to the problem — less theory, more action.', 'PRACTICE', ['practical'], '-al', 'practice → practical (-ce → -cal).'],
  ['The research is still at a ___ stage and hasn’t been tested yet.', 'THEORY', ['theoretical'], '-al', 'theory → theoretical (y → etical).'],
  ['Learning a language is a ___ process that takes years.', 'GRADE', ['gradual'], '-al', 'grade → gradual (поступовий).'],
  ['Air pollution is a ___ problem that affects the whole country.', 'NATION', ['national'], '-al', 'nation → national.'],
  ['Be ___ when you cross this road — cars drive very fast here.', 'CARE', ['careful'], '-ful', 'care → careful.'],
  ['Leaving the door unlocked was a ___ mistake.', 'CARE', ['careless'], '-less', 'care → careless (недбалий).'],
  ['Some passengers were ___ about the delay, but most stayed calm.', 'FURY', ['furious'], '-ous', 'fury → furious: y → i + -ous.'],
  ['With enough practice, playing the piano became almost ___ for her.', 'EFFORT', ['effortless'], '-less', 'effort → effortless (без зусиль).'],
  ['The volcano is still ___ and could erupt at any time.', 'ACT', ['active'], '-ive', 'act → active.'],
  ['These tickets are not ___ — you cannot get your money back.', 'REFUND', ['refundable'], '-able', 'refund → refundable.'],
  ['Not all ___ snakes are dangerous to humans.', 'POISON', ['poisonous'], '-ous', 'poison → poisonous.'],
  ['Without money or support, the plan was ___ from the start.', 'HOPE', ['hopeless'], '-less', 'hope → hopeless (безнадійний).'],
]

// ---------- Week 3 · Negative prefixes ----------
const NEG: Row[] = [
  ['She felt ___ about walking home alone so late at night.', 'EASE', ['uneasy'], 'un-', 'ease → easy → uneasy: два кроки — суфікс -y і префікс un-.'],
  ['Many customers were ___ with the slow service.', 'SATISFY', ['dissatisfied', 'unsatisfied'], 'dis-', 'satisfy → satisfied → dissatisfied. «Незадоволений обслуговуванням» — найчастіше dissatisfied.'],
  ['People who are ___ of other cultures often avoid travelling.', 'TOLERATE', ['intolerant'], 'in-', 'tolerate → tolerant → intolerant (of).'],
  ['It is ___ to drive without a licence.', 'LEGAL', ['illegal'], 'il-', 'Перед l — префікс il-: illegal, illogical, illiterate.'],
  ['His handwriting was so messy that it was almost ___.', 'LEGIBLE', ['illegible'], 'il-', 'legible → illegible (il- перед l).'],
  ['He ___ the instructions and built the shelf upside down.', 'UNDERSTAND', ['misunderstood'], 'mis-', 'mis- = «неправильно»: misunderstand → misunderstood (минулий час!).'],
  ['It is ___ to expect a beginner to speak fluently after one month.', 'REALISTIC', ['unrealistic'], 'un-', 'realistic → unrealistic.'],
  ['The two programs are ___, so they can’t share files.', 'COMPATIBLE', ['incompatible'], 'in-', 'compatible → incompatible.'],
  ['Leaving the dog alone for two days was completely ___.', 'RESPONSIBLE', ['irresponsible'], 'ir-', 'Перед r — префікс ir-: irresponsible, irregular, irrelevant.'],
  ['His story sounded so ___ that nobody believed him.', 'PROBABLE', ['improbable'], 'im-', 'Перед p, m, b — префікс im-: improbable, impossible, immature.'],
  ['The workers ___ the new manager because he never kept his promises.', 'TRUST', ['distrusted', 'mistrusted'], 'dis-', 'trust → distrust / mistrust. Минулий час → -ed.'],
  ['The results were ___ because the sample was too small.', 'CONCLUSIVE', ['inconclusive'], 'in-', 'conclusive → inconclusive (непереконливий, без висновку).'],
  ['Don’t be so ___ — wait for your turn!', 'PATIENT', ['impatient'], 'im-', 'patient → impatient (im- перед p).'],
  ['The decision seemed completely ___ — there was no logic behind it.', 'RATIONAL', ['irrational'], 'ir-', 'rational → irrational (ir- перед r).'],
  ['The theory was ___ by later experiments.', 'PROVE', ['disproved'], 'dis-', 'prove → disprove (спростувати) → disproved. Пасив: was + V3.'],
  ['He was ___ for the job because he had no experience.', 'SUIT', ['unsuitable'], 'un-', 'suit → suitable → unsuitable: префікс + суфікс одночасно.'],
  ['The minister was accused of ___ the public about the real costs.', 'LEAD', ['misleading'], 'mis-', 'mislead (вводити в оману). Після of → -ing: misleading.'],
  ['It’s ___ to compare the two cities — they are completely different.', 'FAIR', ['unfair'], 'un-', 'fair → unfair.'],
  ['There seems to be an ___ number of stars in the sky.', 'FINITE', ['infinite'], 'in-', 'finite → infinite. Зверни увагу на вимову: ˈɪnfɪnət.'],
  ['Her parents’ ___ of her plans surprised everyone.', 'APPROVE', ['disapproval'], 'dis-', 'approve → disapprove → disapproval: префікс dis- + суфікс -al.'],
  ['___ drivers are more likely to have accidents.', 'EXPERIENCE', ['inexperienced'], 'in-', 'experience → experienced → inexperienced. Велика літера, бо початок речення — регістр не важливий.'],
  ['The fire was caused by the ___ use of electrical equipment.', 'PROPER', ['improper'], 'im-', 'proper → improper (im- перед p).'],
  ['The meeting was ___ — nothing was decided.', 'PRODUCTIVE', ['unproductive'], 'un-', 'productive → unproductive.'],
  ['The guard ___ the visitor for a thief and called the police.', 'TAKE', ['mistook'], 'mis-', 'mistake sb for sb — помилково прийняти за когось. Минулий час: mistook.'],
  ['His behaviour at the party was totally ___.', 'ACCEPT', ['unacceptable'], 'un-', 'accept → acceptable → unacceptable.'],
  ['Many young people feel ___ from politics.', 'CONNECT', ['disconnected'], 'dis-', 'connect → disconnect → disconnected (feel + прикметник).'],
  ['The two reports gave ___ figures, so we don’t know which is right.', 'CONSISTENT', ['inconsistent'], 'in-', 'consistent → inconsistent.'],
  ['Her grandmother’s ring was ___ — there was no other like it.', 'REPLACE', ['irreplaceable'], 'ir-', 'replace → replaceable → irreplaceable (ir- перед r).'],
  ['At the start of the season, winning the cup seemed ___.', 'IMAGINE', ['unimaginable'], 'un-', 'imagine → imaginable → unimaginable.'],
  ['Some experts remain ___ about the benefits of the new diet.', 'CONVINCE', ['unconvinced'], 'un-', 'convince → convinced → unconvinced.'],
  ['The error was ___ — he didn’t mean to delete the file.', 'INTENTION', ['unintentional'], 'un-', 'intention → intentional → unintentional.'],
  ['Readers complained about the ___ of the facts in the article.', 'REPRESENT', ['misrepresentation'], 'mis-', 'represent → misrepresent → misrepresentation: префікс mis- + суфікс -ation.'],
]

export const WF_ITEMS: WfItem[] = [...make('noun', 'wf1', NOUN), ...make('adj', 'wf2', ADJ), ...make('neg', 'wf3', NEG)]

/** Word sorter: part of speech by suffix. */
export type Pos = 'noun' | 'adj' | 'verb' | 'adv'
export const SORTER_WORDS: Array<[string, Pos]> = [
  ['assessment', 'noun'], ['boldness', 'noun'], ['diversity', 'noun'], ['resemblance', 'noun'], ['negotiation', 'noun'],
  ['confidence', 'noun'], ['emission', 'noun'], ['versatility', 'noun'], ['achievement', 'noun'], ['observation', 'noun'],
  ['persuasive', 'adj'], ['flawless', 'adj'], ['reliable', 'adj'], ['anxious', 'adj'], ['theoretical', 'adj'],
  ['excessive', 'adj'], ['effortless', 'adj'], ['flexible', 'adj'], ['dangerous', 'adj'], ['harmful', 'adj'],
  ['sharpen', 'verb'], ['broaden', 'verb'], ['loosen', 'verb'], ['modernise', 'verb'], ['simplify', 'verb'],
  ['decipher', 'verb'], ['strengthen', 'verb'], ['clarify', 'verb'], ['enlarge', 'verb'], ['criticise', 'verb'],
  ['consequently', 'adv'], ['gradually', 'adv'], ['reluctantly', 'adv'], ['eagerly', 'adv'], ['merely', 'adv'],
  ['seldom', 'adv'], ['accordingly', 'adv'], ['deliberately', 'adv'], ['increasingly', 'adv'], ['nevertheless', 'adv'],
]

export const POS_LABEL: Record<Pos, { en: string; ua: string; hint: string }> = {
  noun: { en: 'Noun', ua: 'іменник', hint: '-tion -ment -ness -ity -ance/-ence' },
  adj: { en: 'Adjective', ua: 'прикметник', hint: '-ive -ous -able/-ible -al -ful/-less' },
  verb: { en: 'Verb', ua: 'дієслово', hint: '-en -ise/-ize -ify, en-' },
  adv: { en: 'Adverb', ua: 'прислівник', hint: 'найчастіше -ly' },
}
