import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { db, nowTs } from './db'
import { write } from './sync'
import { isoDay } from './dates'

/* Active time on the learning screens — ONE way of counting time for the student, the teacher and the parents' report.
   A second counts when: a learning page is open, the tab is on screen, and she did something recently
   (a tap, a scroll, typing) — or audio is playing. Cards and games: 30 s without any action stops the clock;
   tasks, texts and theory: 90 s (reading and thinking). Stored per day and kind as “~t:<day>:<kind>” in theory_marks
   (seconds), so it syncs like everything else. */

export type TimeKind = 'tasks' | 'words' | 'theory' | 'games'
export const TIME_PREFIX = '~t:'
export const isTimeMark = (topic?: string) => !!topic && topic.startsWith(TIME_PREFIX)

/** Which kind of learning a page is (null: not counted — Today, lists, settings). */
export function kindOf(path: string): TimeKind | null {
  if (path === '/study' || path === '/workout') return 'words'
  if (path.startsWith('/play/') || path.startsWith('/train/sorter') || path.startsWith('/train/builder')) return 'games'
  if (/^\/train\/(theory|secret)\//.test(path) || /^\/train\/grammar\/[^/]+$/.test(path) || path === '/review-week' || path.startsWith('/train/traps')) return 'theory'
  if (/^\/train\/(wf|wf-exam|bet|clock|mix|mock|pdf|drill|item|top10|review\/go|grammar\/[^/]+\/practice|listening|reading|gap|set)/.test(path)) return 'tasks'
  return null
}
const IDLE: Record<TimeKind, number> = { words: 30, games: 30, tasks: 90, theory: 90 }
const STEP = 5

export async function addActiveTime(sid: string, day: string, kind: TimeKind, secs: number) {
  if (secs <= 0) return
  const topic = `${TIME_PREFIX}${day}:${kind}`
  await db.transaction('rw', 'theory_marks', 'outbox', async () => {
    const m = await db.theory_marks.get([sid, topic])
    const ts = nowTs()
    await write('theory_marks', { student_id: sid, topic, status: null, views: 0, first_seen: m?.first_seen ?? ts, last_seen: ts, seconds: (m?.seconds ?? 0) + Math.round(secs), updated_at: ts })
  })
}

/** Mounted once for the student: counts the active seconds of the page she is on. */
export function useActiveTimeTracker(sid: string | null) {
  const { pathname } = useLocation()
  useEffect(() => {
    const kind = sid ? kindOf(pathname) : null
    if (!kind || !sid) return
    let secs = 0
    let lastAct = Date.now()
    const act = () => { lastAct = Date.now() }
    const playing = () => [...document.querySelectorAll('audio, video')].some((m) => !(m as HTMLMediaElement).paused) || !!window.speechSynthesis?.speaking
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel', 'input'] as const
    events.forEach((e) => window.addEventListener(e, act, { passive: true, capture: true }))
    const t = setInterval(() => {
      if (document.visibilityState === 'visible' && (Date.now() - lastAct < IDLE[kind] * 1000 || playing())) secs += STEP
    }, STEP * 1000)
    const flush = () => { if (secs > 0) { void addActiveTime(sid, isoDay(), kind, secs); secs = 0 } }
    const f = setInterval(flush, 30_000) // often: a closed tab may not finish the last write
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      clearInterval(t); clearInterval(f)
      events.forEach((e) => window.removeEventListener(e, act, { capture: true }))
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [sid, pathname])
}
