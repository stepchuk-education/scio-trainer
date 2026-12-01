import Dexie, { type EntityTable } from 'dexie'
import type { WordProgress, ReviewLog, GameSession, CustomWord, StudentSettings, TestResult, WeekStatus, ItemAttempt, TheoryMark } from './types'

export interface OutboxRow { seq?: number; table: SyncTable; row: Record<string, unknown> }
export interface Meta { key: string; value: unknown }

export type SyncTable = 'word_progress' | 'review_log' | 'game_sessions' | 'custom_words' | 'student_settings' | 'test_results' | 'week_status' | 'item_attempts' | 'theory_marks'

class ScioDB extends Dexie {
  word_progress!: EntityTable<WordProgress>
  review_log!: EntityTable<ReviewLog, 'id'>
  game_sessions!: EntityTable<GameSession, 'id'>
  custom_words!: EntityTable<CustomWord, 'id'>
  student_settings!: EntityTable<StudentSettings, 'student_id'>
  test_results!: EntityTable<TestResult, 'id'>
  week_status!: EntityTable<WeekStatus>
  item_attempts!: EntityTable<ItemAttempt, 'id'>
  theory_marks!: EntityTable<TheoryMark>
  outbox!: EntityTable<OutboxRow, 'seq'>
  meta!: EntityTable<Meta, 'key'>

  constructor() {
    super('scio-trainer')
    this.version(1).stores({
      word_progress: '[student_id+word_id], student_id',
      review_log: 'id, student_id, day',
      game_sessions: 'id, student_id, day',
      custom_words: 'id, student_id',
      student_settings: 'student_id',
      test_results: 'id, student_id',
      week_status: '[student_id+week_n], student_id',
      outbox: '++seq, table',
      meta: 'key',
    })
    this.version(2).stores({ item_attempts: 'id, student_id, day, item_id' })
    this.version(3).stores({ theory_marks: '[student_id+topic], student_id' })
  }
}

export const db = new ScioDB()

export const PK: Record<SyncTable, string> = {
  word_progress: 'student_id,word_id',
  review_log: 'id',
  game_sessions: 'id',
  custom_words: 'id',
  student_settings: 'student_id',
  test_results: 'id',
  week_status: 'student_id,week_n',
  item_attempts: 'id',
  theory_marks: 'student_id,topic',
}

export const uid = () => crypto.randomUUID()
export const nowTs = () => new Date().toISOString()
