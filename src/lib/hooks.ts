import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { getSync, onSync } from './sync'
import { defaultSettings } from './repo'
import { allWords } from './words'
import { isoDay } from './dates'
import type { WordProgress, CustomWord, StudentSettings, ReviewLog, GameSession, TestResult, WeekStatus, ItemAttempt } from './types'

export function useProgressMap(sid: string) {
  const rows = useLiveQuery(() => db.word_progress.where('student_id').equals(sid).toArray(), [sid])
  return useMemo(() => new Map<string, WordProgress>((rows ?? []).map((r) => [r.word_id, r])), [rows])
}

export function useCustomWords(sid: string): CustomWord[] {
  return useLiveQuery(() => db.custom_words.where('student_id').equals(sid).toArray(), [sid]) ?? []
}

export function useAllWords(sid: string) {
  const custom = useCustomWords(sid)
  return useMemo(() => allWords(custom), [custom])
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

export function useAttempts(sid: string): ItemAttempt[] | undefined {
  return useLiveQuery(() => db.item_attempts.where('student_id').equals(sid).toArray(), [sid])?.filter((a) => !a.deleted)
}
