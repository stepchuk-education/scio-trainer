/* Recommended time for each kind of work (minutes), agreed with the teacher.
   Used by the to-do list (“≈ N min”), the Today estimate, the week score and the week summary.
   Theory is not “read and go”: examples, an own sentence, unknown words into the dictionary. */

export const NORM = {
  theory: 15, // one theory topic or secret
  grammarEx: 1.5, // one grammar exercise (8 ≈ 12 min)
  grammarRule: 10, // reading the rule of a grammar topic when it has no separate theory page
  wfSentence: 0.8, // one word-formation sentence (25 ≈ 20 min)
  listening: 20, // one recording: two plays, questions, check with the script
  reading: 20, // one text: read, questions, unknown words
  gapText: 15, // one gap text
  sentenceGap: 1.2, // one sentence-gap item
  gapTask: 1.9, // one GAP task (8 ≈ 15 min)
  strategyTask: 1.2, // one strategy-game task
  wordsDaily: 20, // yesterday's words + 3 rounds of the new ones, saying them aloud
  gamesDaily: 15, // 4–5 games: every game is one more round of the same words
  mock: 80, // 60 min test + 20 min going through the mistakes
  workoutWord: 1.5, // one word in the word workout (five short exercises)
} as const

/** Recommended practice per week: about an hour a day (words 20 + games 15 + tasks ≈ 25–45). */
export const WEEK_MINUTES = 420
/** Active days that give the full regularity score. */
export const WEEK_DAYS = 5

/** Longest time one answer may count for (so sitting idle does not add up). Minutes. */
export function answerCap(statKey: string): number {
  if (statKey === 'en_listening' || statKey === 'en_long_text' || statKey === 'en_short_texts' || statKey.startsWith('gap_')) return 4
  if (statKey.startsWith('grammar:')) return 2.5
  if (statKey === 'en_word_formation' || statKey === 'en_gap_text' || statKey === 'en_sentence_gap') return 2
  return 3
}
