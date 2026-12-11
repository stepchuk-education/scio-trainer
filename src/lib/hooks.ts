import { isWorkoutProgress } from './weekScore'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { getSync, onSync } from './sync'
import { defaultSettings } from './repo'
import { planOf, wordsOf } from './wordPlan'
import { isoDay } from './dates'
import { openWeeks, isWeekOpen } from './access'
import type { WordProgress, CustomWord, StudentSettings, ReviewLog, GameSession, TestResult, WeekStatus, ItemAttempt, TheoryMark } from './types'

export function useProgressMap(sid: string) {
  const rows = useLiveQuery(() => db.word_progress.where('student_id').equals(sid).toArray(), [sid])
  return useMemo(() => new Map<string, WordProgress>((rows ?? []).map((r) => [r.word_id, r])), [rows])
}

export function useCustomWords(sid: string): CustomWord[] {
  return useLiveQuery(() => db.custom_words.where('student_id').equals(sid).toArray(), [sid]) ?? []
}

/** All words of the student: the packs of her word plan (v1 / v2) + her own words. */
export function useAllWords(sid: string) {
  const custom = useCustomWords(sid)
  const packs = usePacks(sid)
  return useMemo(() => wordsOf(packs, custom), [custom, packs])
}

/** The word packs of the student's plan. */
export function usePacks(sid: string) {
  const settings = useSettings(sid)
  return useMemo(() => planOf(settings).packs, [settings])
}

export function useSettings(sid: string): StudentSettings {
  const s = useLiveQuery(() => db.student_settings.get(sid), [sid])
  return s ?? defaultSettings(sid)
}

export function useLogs(sid: string): ReviewLog[] {
  return useLiveQuery(() => db.review_log.where('student_id').equals(sid).toArray(), [sid])?.filter((l) => !l.deleted) ?? []
}

export function useGames(sid: string): GameSession[] {
  return useLiveQuery(() => db.game_sessions.where('student_id').equals(sid).toArray(), [sid])?.filter((g) => !g.deleted) ?? []
}

export function useLocalResults(sid: string): TestResult[] {
  return useLiveQuery(() => db.test_results.where('student_id').equals(sid).toArray(), [sid])?.filter((r) => !r.deleted) ?? []
}

export function useLocalWeekStatus(sid: string): WeekStatus[] {
  return useLiveQuery(() => db.week_status.where('student_id').equals(sid).toArray(), [sid]) ?? []
}

export function useSyncState() {
  const snap = useSyncExternalStore(onSync, () => JSON.stringify(getSync()))
  return JSON.parse(snap) as ReturnType<typeof getSync>
}

/** Today's date in Prague time; re-renders after midnight. */
export function useToday(): string {
  const [d, setD] = useState(isoDay())
  useEffect(() => {
    const t = setInterval(() => setD(isoDay()), 60_000)
    return () => clearInterval(t)
  }, [])
  return d
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const h = () => setM(mq.matches)
    mq.addEventListener('change', h)
    return () => mq.removeEventListener('change', h)
  }, [q])
  return m
}

/** Answers. Workout progress marks are kept apart (useWorkoutMarks): they are not answers. */
export function useAttempts(sid: string): ItemAttempt[] | undefined {
  return useLiveQuery(() => db.item_attempts.where('student_id').equals(sid).toArray(), [sid])?.filter((a) => !a.deleted && !isWorkoutProgress(a.item_id))
}
/** Where she paused in word workouts (and the time spent there). */
export function useWorkoutMarks(sid: string): ItemAttempt[] | undefined {
  return useLiveQuery(() => db.item_attempts.where('student_id').equals(sid).toArray(), [sid])?.filter((a) => !a.deleted && isWorkoutProgress(a.item_id))
}

/** Access to program weeks for the signed-in user (teacher: everything open). */
export function useAccess(sid: string, teacher: boolean) {
  const today = useToday()
  const settings = useSettings(sid)
  const statuses = useLocalWeekStatus(sid)
  const a = openWeeks(today, settings.attempt2, statuses)
  return { ...a, teacher, isOpen: (week: number) => isWeekOpen(week, a, teacher), attempt2: settings.attempt2 }
}

export function useTheoryMarks(sid: string): Map<string, TheoryMark> {
  const rows = useLiveQuery(() => db.theory_marks.where('student_id').equals(sid).toArray(), [sid])
  return useMemo(() => new Map((rows ?? []).map((r) => [r.topic, r])), [rows])
}
