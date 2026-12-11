import { isWorkoutProgress } from '../../lib/weekScore'
import { useCallback, useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../lib/db'
import { supabase } from '../../lib/supabase'
import { defaultSettings } from '../../lib/repo'
import type { WordProgress, ReviewLog, GameSession, CustomWord, StudentSettings, TestResult, WeekStatus, ItemAttempt, TheoryMark } from '../../lib/types'

export interface StudentData {
  name: string
  progress: WordProgress[]
  logs: ReviewLog[]
  games: GameSession[]
  custom: CustomWord[]
  settings: StudentSettings
  results: TestResult[]
  weeks: WeekStatus[]
  attempts: ItemAttempt[]
  /** word-workout progress marks (where she paused + time); not answers */
  workout: ItemAttempt[]
  marks: TheoryMark[]
  /** false if the theory_marks table is not created on the server yet (SQL 003 not run) */
  marksReady: boolean
  /** false if the item_attempts table is not created on the server yet */
  attemptsReady: boolean
}

async function fetchAll<T>(table: string, sid: string): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase!.from(table).select('*').eq('student_id', sid).range(from, from + 999)
    if (error) throw error
    out.push(...(data as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}

/** Student data for the teacher: from Supabase (cloud) or from this device (local mode). */
export function useStudentData(sid: string) {
  const [cloudData, setCloudData] = useState<StudentData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(!!supabase)

  const reload = useCallback(async () => {
    if (!supabase) return
    setLoading(true); setError('')
    try {
      const attemptsP = fetchAll<ItemAttempt>('item_attempts', sid).then((a) => ({ a, ok: true })).catch(() => ({ a: [] as ItemAttempt[], ok: false }))
      const marksP = fetchAll<TheoryMark>('theory_marks', sid).then((a) => ({ a, ok: true })).catch(() => ({ a: [] as TheoryMark[], ok: false }))
      const [prof, progress, logs, games, custom, settings, results, weeks, att] = await Promise.all([
        supabase.from('profiles').select('name').eq('id', sid).maybeSingle(),
        fetchAll<WordProgress>('word_progress', sid),
        fetchAll<ReviewLog>('review_log', sid),
        fetchAll<GameSession>('game_sessions', sid),
        fetchAll<CustomWord>('custom_words', sid),
        fetchAll<StudentSettings>('student_settings', sid),
        fetchAll<TestResult>('test_results', sid),
        fetchAll<WeekStatus>('week_status', sid),
        attemptsP,
      ])
      const mk = await marksP
      setCloudData({
        attempts: att.a.filter((x) => !x.deleted && !isWorkoutProgress(x.item_id)), workout: att.a.filter((x) => !x.deleted && isWorkoutProgress(x.item_id)), attemptsReady: att.ok, marks: mk.a, marksReady: mk.ok,
        name: (prof.data?.name as string) || '',
        progress, logs: logs.filter((l) => !l.deleted), games: games.filter((g) => !g.deleted),
        custom: custom.filter((c) => !c.deleted), settings: settings[0] ?? defaultSettings(sid),
        results: results.filter((r) => !r.deleted), weeks,
      })
    } catch (e) {
      setError((e as Error).message)
    } finally { setLoading(false) }
  }, [sid])

  useEffect(() => { void reload() }, [reload])

  const local = useLiveQuery(async (): Promise<StudentData | null> => {
    if (supabase) return null
    const attempts = await db.item_attempts.where('student_id').equals(sid).toArray()
    const marks = await db.theory_marks.where('student_id').equals(sid).toArray()
    const [progress, logs, games, custom, settings, results, weeks] = await Promise.all([
      db.word_progress.where('student_id').equals(sid).toArray(),
      db.review_log.where('student_id').equals(sid).toArray(),
      db.game_sessions.where('student_id').equals(sid).toArray(),
      db.custom_words.where('student_id').equals(sid).toArray(),
      db.student_settings.get(sid),
      db.test_results.where('student_id').equals(sid).toArray(),
      db.week_status.where('student_id').equals(sid).toArray(),
    ])
    let name = ''
    try { name = JSON.parse(localStorage.getItem('scio.localProfile') ?? '{}').name ?? '' } catch { /* empty */ }
    return {
      name, attempts: attempts.filter((x) => !x.deleted && !isWorkoutProgress(x.item_id)), workout: attempts.filter((x) => !x.deleted && isWorkoutProgress(x.item_id)), attemptsReady: true, marks, marksReady: true,
      progress, logs: logs.filter((l) => !l.deleted), games: games.filter((g) => !g.deleted),
      custom: custom.filter((c) => !c.deleted), settings: settings ?? defaultSettings(sid),
      results: results.filter((r) => !r.deleted), weeks,
    }
  }, [sid])

  return { data: supabase ? cloudData : local ?? null, loading: supabase ? loading : !local, error, reload }
}
