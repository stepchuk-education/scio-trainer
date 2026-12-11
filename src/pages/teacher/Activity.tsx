import { useState } from 'react'
import { addDays, fmtUa } from '../../lib/dates'
import { newWordsOn } from '../../lib/stats'
import { statKey } from '../../lib/items'
import { DAILY_NEW } from '../../lib/dailyWords'
import { Card } from '../../ui/kit'
import { practiceMinutes } from '../../lib/weekScore'
import type { StudentData } from './useStudentData'

/* What she did on each day: one stacked bar per day, a segment per kind of work.
   A click on a day shows the details underneath. */

/* colours chosen to be told apart at a glance on a phone (different hues, not shades of one) */
const KINDS = [
  { id: 'words', label: 'Слова (картки)', color: '#C8D96F' },
  { id: 'listening', label: 'Аудіювання', color: '#FA841A' },
  { id: 'reading', label: 'Читання', color: '#F5C842' },
  { id: 'gaps', label: 'Тексти й речення з пропусками', color: '#E5484D' },
  { id: 'grammar', label: 'Граматика', color: '#9B7BF0' },
  { id: 'wf', label: 'Словотвір', color: '#3FA7D6' },
  { id: 'gap', label: 'GAP', color: 'var(--fg)' },
  { id: 'games', label: 'Ігри', color: '#FF6FB5' },
] as const
const GAME_NAME: Record<string, string> = {
  match: 'Match Rush', rush: 'Match Rush', speed: '60-Second Panic', panic: '60-Second Panic', type: 'Spell Check', spell: 'Spell Check',
  sorter: 'Swipe Sort', swipe: 'Swipe Sort', snow: 'Word Snow', shuffle: 'Suffix Shuffle', radio: 'Radio Static', builder: 'Word builder',
}
type Kind = (typeof KINDS)[number]['id']

function kindOf(itemId: string): Kind {
  if (itemId.startsWith('ww:')) return 'words' // the word workout
  const k = statKey(itemId)
  if (k.startsWith('grammar:')) return 'grammar'
  if (k === 'en_listening') return 'listening'
  if (k === 'en_long_text' || k === 'en_short_texts') return 'reading'
  if (k === 'en_gap_text' || k === 'en_sentence_gap') return 'gaps'
  if (k === 'en_word_formation') return 'wf'
  if (k.startsWith('gap_')) return 'gap'
  return 'grammar'
}

export default function Activity({ data, today, days: days0 = 14 }: { data: StudentData; today: string; days?: number }) {
  // a phone shows one week by default, so the bars are wide enough to read; 14 days on request
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches
  const [days, setDays] = useState(narrow ? 7 : days0)
  const list = Array.from({ length: days }, (_, k) => addDays(today, k - days + 1))
  const per = list.map((d) => {
    const c: Record<Kind, number> = { words: 0, listening: 0, reading: 0, gaps: 0, grammar: 0, wf: 0, gap: 0, games: 0 }
    c.words = data.logs.filter((l) => l.day === d).length
    for (const a of data.attempts) if (a.day === d) c[kindOf(a.item_id)]++
    c.words += data.workout.filter((m) => m.day === d).length
    // a game ≈ 5 actions, so it is visible next to cards and tasks
    c.games = data.games.filter((g) => g.day === d).length * 5
    const total = Object.values(c).reduce((s, x) => s + x, 0)
    const played = data.games.filter((g) => g.day === d)
    const min = practiceMinutes([...data.attempts, ...data.workout], data.logs, data.games, data.marks, d, d)
    return { d, c, total, fresh: newWordsOn(data.logs, d), games: played.length, played, min }
  })
  const max = Math.max(10, ...per.map((p) => p.total))
  const [sel, setSel] = useState<string>(() => [...per].reverse().find((p) => p.total > 0)?.d ?? today)
  const day = per.find((p) => p.d === sel)
  const active7 = per.slice(-7).filter((p) => p.total > 0).length

  return (
    <Card className="md:col-span-2" >
      <div id="activity" className="flex items-baseline justify-between gap-3">
        <div className="h-title text-xl">Активність</div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold">{active7}/7 днів · {fmtMin(per.reduce((m, p) => m + p.min.total, 0))}</span>
          <div className="flex rounded-full border border-line p-0.5 text-xs font-bold">
            {[7, 14].map((n) => <button key={n} onClick={() => setDays(n)} className={`rounded-full px-2.5 py-1 ${days === n ? 'bg-fg text-bg' : 'text-muted'}`}>{n} дн.</button>)}
          </div>
        </div>
      </div>
      <div className="mt-5 flex items-end gap-1.5 md:gap-2">
        {per.map((p) => (
          <button key={p.d} onClick={() => setSel(p.d)} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={fmtUa(p.d)}>
            <div className={`flex h-56 w-full flex-col-reverse gap-px overflow-hidden rounded-t-lg md:h-40 ${sel === p.d ? 'ring-2 ring-orange ring-offset-2 ring-offset-card' : ''}`}>
              {p.total === 0
                ? <div className="h-1 w-full bg-grey-200 dark:bg-ink-800" />
                : KINDS.map((k) => p.c[k.id] > 0 && <div key={k.id} style={{ height: `${Math.max(4, (p.c[k.id] / max) * 100)}%`, background: k.color }} />)}
            </div>
            <div className={`text-xs font-bold ${p.d === today ? 'text-accent' : 'text-muted'}`}>{days === 7 ? ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(p.d + 'T12:00:00').getDay()] + ' ' : ''}{p.d.slice(8)}</div>
            <div className={`text-[11px] font-black tabular-nums ${p.min.total ? '' : 'text-muted opacity-40'}`}>{p.min.total ? `${Math.round(p.min.total)}′` : '0'}</div>
            <div className="flex h-4 items-center gap-0.5">
              {p.fresh >= DAILY_NEW && <span className="h-2 w-2 rounded-full bg-matcha" title="денна норма нових слів" />}
              {p.games > 0 && <span className="text-[11px] leading-none" title={`ігор: ${p.games}`}>🎮</span>}
            </div>
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs font-semibold sm:flex sm:flex-wrap">
        {KINDS.map((k) => <span key={k.id} className="flex items-center"><span className="mr-1.5 inline-block h-3 w-3 shrink-0 rounded" style={{ background: k.color }} />{k.label}</span>)}
        <span className="col-span-2 flex items-center text-muted"><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-matcha" />під датою: хвилини активного часу · норма нових слів · 🎮 — грала в ігри</span>
      </div>
      {day && (
        <div className="mt-4 rounded-2xl border border-line p-3 text-sm">
          <div className="font-bold">{fmtUa(day.d)}{day.total === 0 ? <span className="font-semibold text-muted"> · не займалася</span> : <span> · {fmtMin(day.min.total)} <span className="font-semibold text-muted">(завдання {Math.round(day.min.tasks)} · картки {Math.round(day.min.cards)} · ігри {Math.round(day.min.games)} · теорія {Math.round(day.min.theory)} хв)</span></span>}</div>
          {day.total > 0 && (
            <ul className="mt-1.5 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {day.c.words > 0 && <li><Dot c="#C8D96F" />Слова: <b>{day.c.words}</b> карток{day.fresh ? `, з них нових ${day.fresh}` : ''}</li>}
              {KINDS.filter((k) => k.id !== 'words' && k.id !== 'games' && day.c[k.id] > 0).map((k) => <li key={k.id}><Dot c={k.color} />{k.label}: <b>{day.c[k.id]}</b> завд.</li>)}
              {day.games > 0 && <li className="sm:col-span-2"><Dot c="#FF6FB5" />Ігри: <b>{day.games}</b> — {Object.entries(day.played.reduce((m, g) => ({ ...m, [GAME_NAME[g.game] ?? g.game]: (m[GAME_NAME[g.game] ?? g.game] ?? 0) + 1 }), {} as Record<string, number>)).map(([n, k]) => `${n}${k > 1 ? ` ×${k}` : ''}`).join(', ')}</li>}
              {day.games === 0 && <li className="text-muted sm:col-span-2">🎮 Ігор цього дня не було</li>}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}

/** 95 → “1 год 35 хв” */
export const fmtMin = (m: number) => { const r = Math.round(m); return r >= 60 ? `${Math.floor(r / 60)} год${r % 60 ? ` ${r % 60} хв` : ''}` : `${r} хв` }

const Dot = ({ c }: { c: string }) => <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: c }} />
