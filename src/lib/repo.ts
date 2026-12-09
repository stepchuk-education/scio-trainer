import { db, uid, nowTs, type SyncTable } from './db'
import { write, wipeLocal } from './sync'
import { supabase } from './supabase'
import { apply, blank } from './srs'
import { isoDay } from './dates'
import { ATTEMPT1, ATTEMPT2_DEFAULT } from './program'
import type { WordProgress, ReviewAction, CardMode, ReviewLog, CustomWord, StudentSettings, GameSession, TestResult, WeekStatus, ItemAttempt, AttemptContext, TheoryMark, TheoryStatus } from './types'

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

/** A result the student enters herself (e.g. a previous SCIO attempt in the questionnaire). */
export const saveOwnResult = (r: TestResult) => write('test_results', { ...r, updated_at: nowTs() })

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

/* ---------- theory: views + the student's own mark ---------- */
const blankMark = (sid: string, topic: string): TheoryMark => ({ student_id: sid, topic, status: null, views: 0, first_seen: null, last_seen: null, updated_at: new Date(0).toISOString() })

/** Counts an opening of a theory page (at most once per 10 minutes, so re-renders don't inflate it).
 *  Read and write in one transaction: a mark clicked right after opening must not be overwritten. */
export async function viewTheory(sid: string, topic: string) {
  await db.transaction('rw', 'theory_marks', 'outbox', async () => {
    const m = (await db.theory_marks.get([sid, topic])) ?? blankMark(sid, topic)
    const ts = nowTs()
    if (m.last_seen && Date.parse(ts) - Date.parse(m.last_seen) < 10 * 60_000) return
    await write('theory_marks', { ...m, views: m.views + 1, first_seen: m.first_seen ?? ts, last_seen: ts, updated_at: ts })
  })
}

/** Active time on a theory page (seconds), added after each visit. */
export async function addTheoryTime(sid: string, topic: string, secs: number) {
  if (secs < 10) return
  await db.transaction('rw', 'theory_marks', 'outbox', async () => {
    const m = (await db.theory_marks.get([sid, topic])) ?? blankMark(sid, topic)
    const ts = nowTs()
    await write('theory_marks', { ...m, seconds: (m.seconds ?? 0) + Math.round(secs), first_seen: m.first_seen ?? ts, last_seen: ts, views: Math.max(1, m.views), updated_at: ts })
  })
}

export async function markTheory(sid: string, topic: string, status: TheoryStatus | null) {
  await db.transaction('rw', 'theory_marks', 'outbox', async () => {
    const m = (await db.theory_marks.get([sid, topic])) ?? blankMark(sid, topic)
    const ts = nowTs()
    await write('theory_marks', { ...m, status, first_seen: m.first_seen ?? ts, last_seen: ts, views: Math.max(1, m.views), updated_at: ts })
  })
}

/* ---------- teacher: reset results / remove a student ---------- */
export async function resetStudentAsTeacher(sid: string) {
  if (supabase) {
    const { error } = await supabase.rpc('reset_student', { sid })
    if (error) throw new Error(error.code === 'PGRST202' ? 'Спершу запустіть у Supabase SQL з файлу supabase/migrations/004_reset.sql' : error.message)
    return
  }
  await wipeLocal(sid)
}

export async function removeStudentAsTeacher(sid: string) {
  if (supabase) {
    const { error } = await supabase.rpc('remove_student', { sid })
    if (error) throw new Error(error.code === 'PGRST202' ? 'Спершу запустіть у Supabase SQL з файлу supabase/migrations/004_reset.sql' : error.message)
    return
  }
  await wipeLocal(sid)
}
