import { useState } from 'react'
import { addDays, fmtUa } from '../../lib/dates'
import { newWordsOn } from '../../lib/stats'
import { statKey } from '../../lib/items'
import { DAILY_NEW } from '../../lib/dailyWords'
import { Card } from '../../ui/kit'
import type { StudentData } from './useStudentData'

/* What she did on each day: one stacked bar per day, a segment per kind of work.
   A click on a day shows the details underneath. */

const KINDS = [
  { id: 'words', label: 'Слова (картки)', color: 'var(--color-matcha)' },
  { id: 'listening', label: 'Аудіювання', color: 'var(--color-orange)' },
  { id: 'reading', label: 'Читання', color: '#F7B267' },
  { id: 'gaps', label: 'Тексти й речення з пропусками', color: 'var(--color-orange-700)' },
  { id: 'grammar', label: 'Граматика', color: '#9aa53b' },
  { id: 'wf', label: 'Словотвір', color: '#6f8fb3' },
  { id: 'gap', label: 'GAP', color: 'var(--fg)' },
  { id: 'games', label: 'Ігри', color: '#a8a8a4' },
] as const
type Kind = (typeof KINDS)[number]['id']

function kindOf(itemId: string): Kind {
  const k = statKey(itemId)
  if (k.startsWith('grammar:')) return 'grammar'
  if (k === 'en_listening') return 'listening'
  if (k === 'en_long_text' || k === 'en_short_texts') return 'reading'
  if (k === 'en_gap_text' || k === 'en_sentence_gap') return 'gaps'
  if (k === 'en_word_formation') return 'wf'
  if (k.startsWith('gap_')) return 'gap'
  return 'grammar'
}

export default function Activity({ data, today, days = 14 }: { data: StudentData; today: string; days?: number }) {
  const list = Array.from({ length: days }, (_, k) => addDays(today, k - days + 1))
  const per = list.map((d) => {
    const c: Record<Kind, number> = { words: 0, listening: 0, reading: 0, gaps: 0, grammar: 0, wf: 0, gap: 0, games: 0 }
    c.words = data.logs.filter((l) => l.day === d).length
    for (const a of data.attempts) if (a.day === d) c[kindOf(a.item_id)]++
    // a game ≈ 5 actions, so it is visible next to cards and tasks
    c.games = data.games.filter((g) => g.day === d).length * 5
    const total = Object.values(c).reduce((s, x) => s + x, 0)
    return { d, c, total, fresh: newWordsOn(data.logs, d), games: data.games.filter((g) => g.day === d).length }
  })
  const max = Math.max(10, ...per.map((p) => p.total))
  const [sel, setSel] = useState<string>(() => [...per].reverse().find((p) => p.total > 0)?.d ?? today)
  const day = per.find((p) => p.d === sel)
  const active7 = per.slice(-7).filter((p) => p.total > 0).length

  return (
    <Card className="md:col-span-2" >
      <div id="activity" className="flex items-baseline justify-between gap-3">
        <div className="h-title text-xl">Активність · {days} днів</div>
        <div className="text-sm font-bold">{active7}/7 днів цього тижня</div>
      </div>
      <div className="mt-5 flex items-end gap-1.5">
        {per.map((p) => (
          <button key={p.d} onClick={() => setSel(p.d)} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={fmtUa(p.d)}>
            <div className={`flex h-32 w-full flex-col-reverse overflow-hidden rounded-t-md ${sel === p.d ? 'ring-2 ring-orange ring-offset-2 ring-offset-card' : ''}`}>
              {p.total === 0
                ? <div className="h-1 w-full bg-grey-200 dark:bg-ink-800" />
                : KINDS.map((k) => p.c[k.id] > 0 && <div key={k.id} style={{ height: `${Math.max(3, (p.c[k.id] / max) * 128)}px`, background: k.color }} />)}
            </div>
            <div className={`text-[10px] font-bold ${p.d === today ? 'text-accent' : 'text-muted'}`}>{p.d.slice(8)}</div>
            <div className={`h-1.5 w-1.5 rounded-full ${p.fresh >= DAILY_NEW ? 'bg-matcha' : 'bg-transparent'}`} title="денна норма нових слів" />
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-muted">
        {KINDS.map((k) => <span key={k.id}><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: k.color }} />{k.label}</span>)}
        <span><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-matcha" />під датою: норма нових слів виконана</span>
      </div>
      {day && (
        <div className="mt-4 rounded-2xl border border-line p-3 text-sm">
          <div className="font-bold">{fmtUa(day.d)}{day.total === 0 && <span className="font-semibold text-muted"> · не займалася</span>}</div>
          {day.total > 0 && (
            <ul className="mt-1.5 grid gap-x-6 gap-y-1 sm:grid-cols-2">
              {day.c.words > 0 && <li><Dot c="var(--color-matcha)" />Слова: <b>{day.c.words}</b> карток{day.fresh ? `, з них нових ${day.fresh}` : ''}</li>}
              {KINDS.filter((k) => k.id !== 'words' && k.id !== 'games' && day.c[k.id] > 0).map((k) => <li key={k.id}><Dot c={k.color} />{k.label}: <b>{day.c[k.id]}</b> завд.</li>)}
              {day.games > 0 && <li><Dot c="#a8a8a4" />Ігри: <b>{day.games}</b></li>}
            </ul>
          )}
        </div>
      )}
    </Card>
  )
}

const Dot = ({ c }: { c: string }) => <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: c }} />
