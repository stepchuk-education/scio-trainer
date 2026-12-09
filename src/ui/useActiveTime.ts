import { useEffect } from 'react'
import { addTheoryTime } from '../lib/repo'

/* Active time on a theory page: counted in 5-second steps, only while the page is visible and she did
   something (scrolled, touched, typed) in the last minute; at most 25 minutes per visit.
   Saved when she leaves the page or switches away from the app. */
const STEP = 5, IDLE = 60, MAX = 25 * 60

export function useActiveTime(sid: string, topic: string, on = true) {
  useEffect(() => {
    if (!on) return
    let secs = 0
    let lastAct = Date.now()
    const act = () => { lastAct = Date.now() }
    const events = ['scroll', 'pointerdown', 'keydown', 'touchstart', 'wheel'] as const
    events.forEach((e) => window.addEventListener(e, act, { passive: true }))
    const t = setInterval(() => {
      if (document.visibilityState === 'visible' && Date.now() - lastAct < IDLE * 1000 && secs < MAX) secs += STEP
    }, STEP * 1000)
    const flush = () => { if (secs >= 10) { void addTheoryTime(sid, topic, secs); secs = 0 } }
    const onHide = () => { if (document.visibilityState === 'hidden') flush() }
    document.addEventListener('visibilitychange', onHide)
    return () => {
      clearInterval(t)
      events.forEach((e) => window.removeEventListener(e, act))
      document.removeEventListener('visibilitychange', onHide)
      flush()
    }
  }, [sid, topic, on])
}
