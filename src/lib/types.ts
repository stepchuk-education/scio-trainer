export type WordStatus = 'new' | 'not_yet' | 'learned' | 'known'
export type CardMode = 'en_ua' | 'ua_en'
export type Role = 'student' | 'teacher'

export interface WordProgress {
  student_id: string
  word_id: string
  status: WordStatus
  /** next review day (YYYY-MM-DD) for learned words; for not_yet — when to show again */
  due: string | null
  interval: number
  reps: number
  lapses: number
  updated_at: string
}

export type ReviewAction = 'know' | 'not_yet' | 'learned' | 'review_ok' | 'review_fail'

export interface ReviewLog {
  id: string
  student_id: string
  word_id: string
  action: ReviewAction
  mode: CardMode
  day: string
  created_at: string
  updated_at: string
  deleted: boolean
}

export interface GameSession {
  id: string
  student_id: string
  game: 'match' | 'speed' | 'type' | 'builder' | 'sorter' | 'rush' | 'panic' | 'spell' | 'swipe' | 'snow' | 'shuffle' | 'radio' // old ids keep the first scoring
  score: number
  total: number
  duration_s: number
  day: string
  created_at: string
  updated_at: string
  deleted: boolean
}

export interface CustomWord {
  id: string
  student_id: string
  en: string
  ua: string
  example: string
  created_at: string
  updated_at: string
  deleted: boolean
}

export interface StudentSettings {
  student_id: string
  attempt1: string
  attempt2: string
  rules: string[]
  updated_at: string
}

export interface TestResult {
  id: string
  student_id: string
  exam: 'en' | 'gap'
  kind: 'real' | 'mock'
  date: string
  correct: number
  wrong: number
  skipped: number
  wf_filled: number | null
  score: number
  percentile: number | null
  by_section: Record<string, [number, number, number]> | null
  note: string
  updated_at: string
  deleted: boolean
}

export interface WeekStatus {
  student_id: string
  week_n: number
  done: boolean
  comment: string
  /** teacher opened this week early for the student */
  unlocked?: boolean
  updated_at: string
}

export interface Profile {
  id: string
  name: string
  role: Role
  email?: string
  /** access: a new student waits for the teacher's approval (missing = the SQL 005 is not run yet → full access) */
  status?: 'pending' | 'active' | 'blocked'
}

export interface Word {
  id: string
  en: string
  ua: string
  example?: string
  seen?: boolean
  pack: number | 'mine' | 'scio'
  /** word-formation pairs (“threaten → threatening”): part of speech of the new word */
  pos?: 'noun' | 'adj' | 'verb' | 'adv'
  /** …and the base word’s part of speech + translation */
  base?: { pos: 'noun' | 'adj' | 'verb' | 'adv'; ua: string }
  /** SCIO dictionary words: CEFR level shown on the card */
  level?: string
}

export type AttemptContext = 'wf' | 'grammar' | 'drill' | 'review' | 'race' | 'mock' | 'builder' | 'sorter' | 'bet' | 'clock' | 'mix' | 'workout'

/** One answer to one practice item. */
export interface ItemAttempt {
  id: string
  student_id: string
  item_id: string
  /** answer given: option index as string, typed text, or '' for skip */
  answer: string
  correct: boolean
  skipped: boolean
  /** how many options she crossed out before answering (strategy) */
  eliminated: number | null
  time_ms: number
  context: AttemptContext
  day: string
  created_at: string
  updated_at: string
  deleted: boolean
}

export type TheoryStatus = 'got' | 'review' | 'lost'

/** The student's own note on a piece of theory (a secret, a rule, a word-formation scheme) + whether she opens it. */
export interface TheoryMark {
  student_id: string
  /** 'secret:<id>' | 'wf:<group>' | 'gr:<topic>' */
  topic: string
  status: TheoryStatus | null
  views: number
  first_seen: string | null
  last_seen: string | null
  /** active seconds on the topic page (SQL 007) */
  seconds?: number
  updated_at: string
}
