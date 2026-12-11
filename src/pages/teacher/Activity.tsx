import { useMemo, useState } from 'react'
import { addDays, fmtUa } from '../../lib/dates'
import { newWordsOn } from '../../lib/stats'
import { DAILY_NEW } from '../../lib/dailyWords'
import { timeSplit, type TimeSplit } from '../../lib/timeSplit'
import { Card } from '../../ui/kit'
import Accuracy from './Accuracy'
import type { StudentData } from './useStudentData'

/* The teacher's main panel: how much time, on what, and how well.
   Bars = active minutes per day by kind of work. Below: where the time went (time matters for reading, words,
   theory, games; “the rest” opens into numbers of tasks), then accuracy with the mistakes behind it. */

const KINDS = [
  { id: 'reading', label: 'Читання', color: '#F5C842' },
  { id: 'words', label: 'Слова', color: '#C8D96F' },
  { id: 'theory', label: 'Теорія й секретики', color: '#9B7BF0' },
  { id: 'games', label: 'Ігри', color: '#FF6FB5' },
  { id: 'rest', label: 'Завдання', color: '#3FA7D6' },
] as const
type Kind = (typeof KINDS)[number]['id']
export const GAME_NAME: Record<string, string> = {
  match: 'Match Rush', rush: 'Match Rush', speed: '60-Second Panic', panic: '60-Second Panic', type: 'Spell Check', spell: 'Spell Check',
  sorter: 'Swipe Sort', swipe: 'Swipe Sort', snow: 'Word Snow', shuffle: 'Suffix Shuffle', radio: 'Radio Static', builder: 'Word builder',
}

const kindMin = (t: TimeSplit): Record<Kind, number> => ({ reading: t.long.min + t.short.min, words: t.words.min, theory: t.theory.min, games: t.games.min, rest: t.rest.min })

/** 95 → “1 год 35 хв” */
export const fmtMin = (m: number) => { const r = Math.round(m); return r >= 60 ? `${Math.floor(r / 60)} год${r % 60 ? ` ${r % 60} хв` : ''}` : `${r} хв` }

export default function Activity({ data, today, days: days0 = 14 }: { data: StudentData; today: string; days?: number }) {
  const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 640px)').matches
  const [days, setDays] = useState(narrow ? 7 : days0)
  const list = useMemo(() => Array.from({ length: days }, (_, k) => addDays(today, k - days + 1)), [days, today])
  const per = useMemo(() => list.map((d) => {
    const t = timeSplit(data, d, d)
    return { d, t, k: kindMin(t), fresh: newWordsOn(data.logs, d), games: data.games.filter((g) => g.day === d) }
  }), [list, data])
  const period = useMemo(() => timeSplit(data, list[0], today), [data, list, today])
  const max = Math.max(30, ...per.map((p) => p.t.total))
  const [sel, setSel] = useState<string | null>(null)
  const day = per.find((p) => p.d === sel)
  const active = per.filter((p) => p.t.total > 0).length

  return (
    <Card className="flex flex-col gap-5">
      <div id="activity" className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <div className="h-title text-xl">Активність</div>
          <div className="text-sm font-semibold text-muted"><b className="text-fg">{fmtMin(period.total)}</b> за {days} днів · активних днів {active}/{days}</div>
        </div>
        <div className="flex rounded-full border border-line p-0.5 text-xs font-bold">
          {[7, 14].map((n) => <button key={n} onClick={() => { setDays(n); setSel(null) }} className={`rounded-full px-2.5 py-1 ${days === n ? 'bg-fg text-bg' : 'text-muted'}`}>{n} дн.</button>)}
        </div>
      </div>

      {/* minutes per day, by kind of work */}
      <div>
        <div className="flex items-end gap-1.5 md:gap-2">
          {per.map((p) => (
            <button key={p.d} onClick={() => setSel(sel === p.d ? null : p.d)} className="flex min-w-0 flex-1 flex-col items-center gap-1" title={`${fmtUa(p.d)} · ${fmtMin(p.t.total)}`}>
              <span className={`text-[11px] font-black tabular-nums ${p.t.total ? '' : 'opacity-30'}`}>{p.t.total ? Math.round(p.t.total) : '·'}</span>
              <div className={`flex h-40 w-full flex-col-reverse gap-px overflow-hidden rounded-t-lg ${sel === p.d ? 'ring-2 ring-orange ring-offset-2 ring-offset-card' : ''}`}>
                {p.t.total === 0 ? <div className="h-1 w-full bg-grey-200 dark:bg-ink-800" />
                  : KINDS.map((k) => p.k[k.id] > 0.3 && <div key={k.id} style={{ height: `${Math.max(3, (p.k[k.id] / max) * 100)}%`, background: k.color }} />)}
              </div>
              <div className={`text-xs font-bold ${p.d === today ? 'text-accent' : 'text-muted'}`}>{days === 7 ? ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(p.d + 'T12:00:00').getDay()] + ' ' : ''}{p.d.slice(8)}</div>
              <div className="flex h-3 items-center gap-0.5">
                {p.fresh >= DAILY_NEW && <span className="h-2 w-2 rounded-full bg-matcha" title="денна норма нових слів" />}
                {p.games.length > 0 && <span className="text-[10px] leading-none">🎮</span>}
              </div>
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
          {KINDS.map((k) => <span key={k.id} className="flex items-center"><span className="mr-1.5 inline-block h-3 w-3 rounded" style={{ background: k.color }} />{k.label}</span>)}
          <span className="text-muted">число над стовпчиком — хвилини · натисніть на день</span>
        </div>
      </div>

      <div className="rounded-2xl border border-line p-3">
        <div className="mb-2 text-sm font-bold">{day ? <>{fmtUa(day.d)} · {fmtMin(day.t.total)}</> : <>За {days} днів · {fmtMin(period.total)}</>}{day && <button className="ml-2 text-xs font-bold text-muted underline" onClick={() => setSel(null)}>показати весь період</button>}</div>
        <SplitView t={day ? day.t : period} games={day ? day.games : data.games.filter((g) => g.day >= list[0])} />
      </div>

      <Accuracy data={data} from={list[0]} title={`Точність і помилки · ${days} днів`} />
    </Card>
  )
}

/** Time where it matters; the rest opens into numbers of tasks. */
export function SplitView({ t, games }: { t: TimeSplit; games: Array<{ game: string; duration_s?: number }> }) {
  const [rest, setRest] = useState(false)
  const per = (min: number, n: number) => (n ? ` · ≈ ${Math.round(min / n)} хв на текст` : '')
  const byGame = Object.entries(games.reduce((m, g) => ({ ...m, [GAME_NAME[g.game] ?? g.game]: (m[GAME_NAME[g.game] ?? g.game] ?? 0) + 1 }), {} as Record<string, number>))
  const Line = ({ c, l, v, sub }: { c: string; l: string; v: number; sub?: string }) => (
    <li className="flex items-baseline justify-between gap-3 py-1.5">
      <span className="min-w-0"><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: c }} /><b>{l}</b>{sub && <span className="text-xs text-muted"> · {sub}</span>}</span>
      <span className={`shrink-0 font-black tabular-nums ${v < 0.5 ? 'text-muted opacity-50' : ''}`}>{fmtMin(v)}</span>
    </li>
  )
  return (
    <ul className="divide-y divide-line text-sm">
      <Line c="#F5C842" l="Довгі тексти" v={t.long.min} sub={t.long.texts ? `${t.long.texts} ${t.long.texts === 1 ? 'текст' : 'текстів'}${per(t.long.min, t.long.texts)}` : 'не було'} />
      <Line c="#F5C842" l="Короткі тексти" v={t.short.min} sub={t.short.texts ? `${t.short.texts}${per(t.short.min, t.short.texts)}` : 'не було'} />
      <Line c="#C8D96F" l="Слова" v={t.words.min} sub={[t.words.cards > 0.5 && `картки ${Math.round(t.words.cards)}`, t.words.workout > 0.5 && `воркаут ${Math.round(t.words.workout)}`, t.words.builder > 0.5 && `Word builder ${Math.round(t.words.builder)}`].filter(Boolean).join(' · ') + (t.words.min > 0.5 ? ' хв' : '')} />
      <Line c="#9B7BF0" l="Теорія й секретики" v={t.theory.min} sub={t.theory.min > 0.5 ? `секретики ${Math.round(t.theory.secrets)} · теорія ${Math.round(t.theory.other)} хв` : ''} />
      <Line c="#FF6FB5" l="Ігри" v={t.games.min} sub={byGame.length ? byGame.map(([n, k]) => `${n}${k > 1 ? ` ×${k}` : ''}`).join(', ') : ''} />
      <li className="py-1.5">
        <button onClick={() => setRest(!rest)} className="flex w-full items-baseline justify-between gap-3 text-left" disabled={!t.rest.counts.length}>
          <span><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-[#3FA7D6]" /><b>Завдання</b> <span className="text-xs text-muted">· {t.rest.counts.reduce((m, x) => m + x.n, 0)} відповідей {t.rest.counts.length ? (rest ? '▴' : '▾ що саме') : ''}</span></span>
          <span className="shrink-0 font-black tabular-nums">{fmtMin(t.rest.min)}</span>
        </button>
        {rest && <ul className="mt-1.5 grid gap-x-6 gap-y-0.5 pl-4 text-xs sm:grid-cols-2">{t.rest.counts.map((c) => <li key={c.label} className="flex justify-between gap-2"><span>{c.label}</span><b className="tabular-nums">{c.n}</b></li>)}</ul>}
      </li>
    </ul>
  )
}
