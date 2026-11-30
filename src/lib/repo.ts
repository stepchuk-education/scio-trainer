import { db, uid, nowTs, type SyncTable } from './db'
import { write } from './sync'
import { supabase } from './supabase'
import { apply, blank } from './srs'
import { isoDay } from './dates'
import { ATTEMPT1, ATTEMPT2_DEFAULT } from './program'
import type { WordProgress, ReviewAction, CardMode, ReviewLog, CustomWord, StudentSettings, GameSession, TestResult, WeekStatus, ItemAttempt, AttemptContext } from './types'

export interface UndoToken { prev: WordProgress; logId: string; log: ReviewLog }

export async function reviewWord(sid: string, wordId: string, action: ReviewAction, mode: CardMode, prev?: WordProgress): Promise<UndoToken> {
  const today = isoDay()
  const before = prev ?? (await db.word_progress.get([sid, wordId])) ?? blank(sid, wordId)
  const next = apply(before, action, today)
  const ts = nowTs()
  const log: ReviewLog = { id: uid(), student_id: sid, word_id: wordId, action, mode, day: today, created_at: ts, updated_at: ts, deleted: false }
  await write('word_progress', next)
  await write('review_log', log)
  return { prev: before, logId: log.id, log }
}

export async function undoReview(t: UndoToken) {
  const ts = nowTs()
  await write('word_progress', { ...t.prev, updated_at: ts })
  await write('review_log', { ...t.log, deleted: true, updated_at: ts })
}

export async function resetWord(sid: string, wordId: string) {
  await write('word_progress', { ...blank(sid, wordId), updated_at: nowTs() })
}

export async function addCustomWord(sid: string, en: string, ua: string, example: string) {
  const ts = nowTs()
  const w: CustomWord = { id: uid(), student_id: sid, en: en.trim(), ua: ua.trim(), example: example.trim(), created_at: ts, updated_at: ts, deleted: false }
  await write('custom_words', w)
  return w
}

export async function updateCustomWord(w: CustomWord, patch: Partial<CustomWord>) {
  await write('custom_words', { ...w, ...patch, updated_at: nowTs() })
}

export function defaultSettings(sid: string): StudentSettings {
  return { student_id: sid, attempt1: ATTEMPT1, attempt2: ATTEMPT2_DEFAULT, rules: ['', '', ''], updated_at: new Date(0).toISOString() }
}

export async function saveSettings(s: StudentSettings) {
  await write('student_settings', { ...s, updated_at: nowTs() })
}

export async function saveGame(sid: string, game: GameSession['game'], score: number, total: number, duration_s: number) {
  const ts = nowTs()
  await write('game_sessions', { id: uid(), student_id: sid, game, score, total, duration_s: Math.round(duration_s), day: isoDay(), created_at: ts, updated_at: ts, deleted: false } satisfies GameSession)
}

/** Writes that the teacher makes on a student's data. */
async function teacherWrite(table: SyncTable, row: object) {
  if (supabase) {
    const { synced_at: _s, ...clean } = row as Record<string, unknown>
    const { error } = await supabase.from(table).upsert(clean)
    if (error) throw error
  } else {
    await write(table, row, { force: true })
  }
}

export const saveResult = (r: TestResult) => teacherWrite('test_results', { ...r, updated_at: nowTs() })
export const saveWeekStatus = (w: WeekStatus) => teacherWrite('week_status', { ...w, updated_at: nowTs() })
export const saveSettingsAsTeacher = (s: StudentSettings) => teacherWrite('student_settings', { ...s, updated_at: nowTs() })

export async function saveAttempt(sid: string, a: { item_id: string; answer: string; correct: boolean; skipped?: boolean; eliminated?: number | null; time_ms: number; context: AttemptContext }) {
  const ts = nowTs()
  const row: ItemAttempt = {
    id: uid(), student_id: sid, item_id: a.item_id, answer: a.answer, correct: a.correct, skipped: a.skipped ?? false,
    eliminated: a.eliminated ?? null, time_ms: Math.round(a.time_ms), context: a.context, day: isoDay(), created_at: ts, updated_at: ts, deleted: false,
  }
  await write('item_attempts', row)
  return row
}
