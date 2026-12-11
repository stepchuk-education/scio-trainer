import type { ReviewLog } from './types'
import { newWordsOn } from './stats'

/* New words come in small daily portions instead of a whole pack at once:
   5 a day; when they are done she may take “+5 more” twice (busy days ahead, or simply in the mood) — 15 a day at most,
   then “that's all for today”. When the week's pack has no new words left, the extra ones come from the SCIO dictionary. Reviews are not limited. Extra portions are kept on the device. */

export const DAILY_NEW = 5
export const EXTRA_STEP = 5
export const MAX_EXTRA = 10

const key = (sid: string, day: string) => `scio.extraWords.${sid}.${day}`

export function getExtra(sid: string, day: string): number {
  try { return Math.min(MAX_EXTRA, Number(localStorage.getItem(key(sid, day)) ?? 0) || 0) } catch { return 0 }
}

export function addExtra(sid: string, day: string): number {
  const v = Math.min(MAX_EXTRA, getExtra(sid, day) + EXTRA_STEP)
  try { localStorage.setItem(key(sid, day), String(v)) } catch { /* ignore */ }
  return v
}

/** Today's portion of new words: allowance, how many done, how many left, and whether “+5” is still possible. */
export function dailyPortion(sid: string, day: string, logs: ReviewLog[]) {
  const extra = getExtra(sid, day)
  const allowance = DAILY_NEW + extra
  const done = newWordsOn(logs, day)
  return { allowance, done, left: Math.max(0, allowance - done), canAddMore: extra < MAX_EXTRA, extra }
}
