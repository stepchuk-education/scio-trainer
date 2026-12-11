import { useMemo, useState } from 'react'
import { addDays, fmtUa } from '../../lib/dates'
import { newWordsOn } from '../../lib/stats'
import { perDayOf } from '../../lib/dailyWords'
import { timeSplit, type TimeSplit } from '../../lib/timeSplit'
import { Card } from '../../ui/kit'
import { statKey } from '../../lib/items'
import Accuracy, { accTone } from './Accuracy'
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

const SECTIONS = [
  { id: 'listening', label: 'Listening', only: (k: string) => k === 'en_listening' },
  { id: 'reading', label: 'Reading', only: (k: string) => k === 'en_long_text' || k === 'en_short_texts' },
  { id: 'uoe', label: 'Use of English', only: (k: string) => k.startsWith('grammar:') || k === 'en_gap_text' || k === 'en_sentence_gap' || k === 'en_word_formation' },
  { id: 'gap', label: 'GAP', only: (k: string) => k.startsWith('gap_') },
] as const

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
  const activeDays = per.filter((p) => p.t.total > 0)
  const avg = activeDays.length ? period.total / activeDays.length : 0
  const best = [...per].sort((a, b) => b.t.total - a.t.total)[0]
  const wd = (d: string) => ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(d + 'T12:00:00').getDay()]

  return (
    <Card className="flex flex-col gap-5">
      <div id="activity" className="flex items-center justify-between gap-3">
        <div className="h-title text-xl">Активність</div>
        <div className="flex rounded-full border border-line p-0.5 text-xs font-bold">
          {[7, 14].map((n) => <button key={n} onClick={() => { setDays(n); setSel(null) }} className={`rounded-full px-2.5 py-1 ${days === n ? 'bg-fg text-bg' : 'text-muted'}`}>{n} дн.</button>)}
        </div>
      </div>

      {/* three numbers */}
      <div className="grid grid-cols-3 gap-2">
        <Kpi v={fmtMin(period.total)} l={`за ${days} днів`} />
        <Kpi v={fmtMin(avg)} l={`в середньому · ${activeDays.length} акт. дн.`} />
        <Kpi v={best && best.t.total ? fmtMin(best.t.total) : '—'} l={best && best.t.total ? `найбільше · ${wd(best.d)} ${best.d.slice(8)}` : 'найбільше'} />
      </div>

      {/* minutes per day by kind; the dashed line is her average */}
      <div>
        <div className="relative">
          {avg > 0 && <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-fg/40" style={{ bottom: `calc(${(avg / max) * 10}rem + 2.1rem)` }} title={`в середньому ${fmtMin(avg)}`} />}
          <div className="flex items-end gap-1 md:gap-1.5">
            {per.map((p) => (
              <button key={p.d} onClick={() => setSel(sel === p.d ? null : p.d)} className="group flex min-w-0 flex-1 flex-col items-center gap-1" title={`${fmtUa(p.d)} · ${fmtMin(p.t.total)}`}>
                <span className={`text-[11px] font-black tabular-nums ${p.t.total ? '' : 'opacity-0'}`}>{Math.round(p.t.total)}</span>
                <div className={`flex h-40 w-full flex-col-reverse gap-px overflow-hidden rounded-t-md transition group-hover:opacity-80 ${sel === p.d ? 'ring-2 ring-orange ring-offset-2 ring-offset-card' : ''}`}>
                  {p.t.total === 0 ? <div className="h-1 w-full rounded bg-grey-200 dark:bg-ink-800" />
                    : KINDS.map((k) => p.k[k.id] > 0.3 && <div key={k.id} style={{ height: `${Math.max(3, (p.k[k.id] / max) * 100)}%`, background: k.color }} />)}
                </div>
                <div className={`text-[11px] font-bold leading-tight ${p.d === today ? 'text-accent' : 'text-muted'}`}>{days === 7 ? wd(p.d) : p.d.slice(8)}</div>
                <div className="flex h-3 items-center gap-0.5">
                  {p.fresh >= perDayOf(data.settings) && <span className="h-1.5 w-1.5 rounded-full bg-matcha" title="денна норма нових слів" />}
                  {p.games.length > 0 && <span className="text-[9px] leading-none" title="грала">🎮</span>}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-muted">
          {KINDS.map((k) => <span key={k.id} className="flex items-center"><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: k.color }} />{k.label}</span>)}
          <span>┄ середнє</span>
        </div>
      </div>

      {/* where the time went */}
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-2 text-sm font-bold">
          <span>{day ? `${wd(day.d)}, ${fmtUa(day.d)}` : `За ${days} днів`}</span>
          {day && <button className="text-xs font-bold text-muted underline" onClick={() => setSel(null)}>весь період</button>}
        </div>
        <SplitView t={day ? day.t : period} games={day ? day.games : data.games.filter((g) => g.day >= list[0])} />
      </div>

      {/* how well: sections of the test, coloured */}
      <Sections data={data} from={list[0]} days={days} />
    </Card>
  )
}

const Kpi = ({ v, l }: { v: string; l: string }) => (
  <div className="min-w-0 rounded-2xl bg-grey-200/60 px-3 py-2 dark:bg-ink-800"><div className="truncate text-lg font-black tabular-nums md:text-xl">{v}</div><div className="truncate text-[10px] font-bold uppercase tracking-wider text-muted">{l}</div></div>
)

/** Accuracy by section of the test as coloured tiles; a tile opens its task types, a type opens its mistakes. */
function Sections({ data, from, days }: { data: StudentData; from: string; days: number }) {
  const [open, setOpen] = useState<string | null>(null)
  const [all, setAll] = useState(false)
  const since = all ? undefined : from
  const at = data.attempts.filter((a) => !a.item_id.startsWith('ww:') && !a.skipped && (!since || a.day >= since))
  const gapOn = data.attempts.some((a) => statKey(a.item_id).startsWith('gap_'))
  const tiles = SECTIONS.filter((x) => x.id !== 'gap' || gapOn).map((x) => {
    const xs = at.filter((a) => x.only(statKey(a.item_id)))
    return { ...x, n: xs.length, p: xs.length ? xs.filter((a) => a.correct).length / xs.length : null }
  })
  const rated = tiles.filter((t) => t.p != null && t.n >= 5)
  const strong = rated.length > 1 ? [...rated].sort((a, b) => b.p! - a.p!)[0] : null
  const weak = rated.length > 1 ? [...rated].sort((a, b) => a.p! - b.p!)[0] : null
  const sel = tiles.find((t) => t.id === open)
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-sm font-bold">Точність</span>
        <div className="flex rounded-full border border-line p-0.5 text-[11px] font-bold">
          <button onClick={() => setAll(false)} className={`rounded-full px-2 py-0.5 ${!all ? 'bg-fg text-bg' : 'text-muted'}`}>{days} дн.</button>
          <button onClick={() => setAll(true)} className={`rounded-full px-2 py-0.5 ${all ? 'bg-fg text-bg' : 'text-muted'}`}>весь курс</button>
        </div>
      </div>
      <div className={`grid gap-2 ${tiles.length === 4 ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-3'}`}>
        {tiles.map((t) => (
          <button key={t.id} onClick={() => setOpen(open === t.id ? null : t.id)} aria-pressed={open === t.id}
            className={`relative rounded-2xl px-3 py-2.5 text-left transition hover:-translate-y-0.5 ${accTone(t.p)} ${open === t.id ? 'ring-2 ring-fg ring-offset-2 ring-offset-card' : ''}`}>
            <div className="text-xs font-black uppercase tracking-wider opacity-70">{t.label}</div>
            <div className="h-display text-3xl tabular-nums">{t.p == null ? '—' : `${Math.round(t.p * 100)}%`}</div>
            <div className="text-[11px] font-bold opacity-70">{t.n ? `${t.n} відп.` : 'не було'}{t === strong ? ' · 💪 найсильніше' : t === weak && t.p! < 0.75 ? ' · ⚑ працювати' : ''}</div>
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 text-[10px] font-semibold text-muted">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-matcha" />75%+ все ок</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-100" />50–74% нестабільно</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange" />&lt;50% працювати</span>
      </div>
      {sel && <div className="pop mt-3"><Accuracy key={sel.id + String(all)} data={data} from={since} only={sel.only} title={sel.label} compact /></div>}
    </div>
  )
}

/** Where the time went: one bar split by kind, then compact chips; “Завдання” opens into numbers. */
export function SplitView({ t, games }: { t: TimeSplit; games: Array<{ game: string; duration_s?: number }> }) {
  const [rest, setRest] = useState(false)
  const parts = [
    { c: '#F5C842', l: 'Довгі тексти', v: t.long.min, d: t.long.texts ? `${t.long.texts} · ≈${Math.round(t.long.min / t.long.texts)}′/текст` : '' },
    { c: '#E8B92F', l: 'Короткі тексти', v: t.short.min, d: t.short.texts ? `${t.short.texts} · ≈${Math.round(t.short.min / t.short.texts)}′/текст` : '' },
    { c: '#C8D96F', l: 'Слова', v: t.words.min, d: [t.words.cards > 0.5 && `картки ${Math.round(t.words.cards)}′`, t.words.workout > 0.5 && `воркаут ${Math.round(t.words.workout)}′`, t.words.builder > 0.5 && `builder ${Math.round(t.words.builder)}′`].filter(Boolean).join(' · ') },
    { c: '#9B7BF0', l: 'Теорія й секретики', v: t.theory.min, d: t.theory.min > 0.5 ? `секретики ${Math.round(t.theory.secrets)}′ · теорія ${Math.round(t.theory.other)}′` : '' },
    { c: '#FF6FB5', l: 'Ігри', v: t.games.min, d: games.length ? Object.entries(games.reduce((m, g) => ({ ...m, [GAME_NAME[g.game] ?? g.game]: (m[GAME_NAME[g.game] ?? g.game] ?? 0) + 1 }), {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, k]) => `${n}${k > 1 ? ` ×${k}` : ''}`).join(', ') : '' },
    { c: '#3FA7D6', l: 'Завдання', v: t.rest.min, d: `${t.rest.counts.reduce((m, x) => m + x.n, 0)} відп.`, rest: true },
  ]
  const sum = parts.reduce((m, x) => m + x.v, 0)
  if (sum < 0.5) return <p className="text-sm text-muted">Не займалася.</p>
  return (
    <div>
      <div className="flex h-4 overflow-hidden rounded-full">
        {parts.filter((x) => x.v > 0.3).map((x) => <div key={x.l} style={{ width: `${(x.v / sum) * 100}%`, background: x.c }} title={`${x.l} · ${fmtMin(x.v)}`} />)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5 md:grid-cols-3">
        {parts.map((x) => {
          const Tag = x.rest && t.rest.counts.length ? 'button' : 'div'
          return (
            <Tag key={x.l} {...(Tag === 'button' ? { onClick: () => setRest(!rest) } : {})} className={`min-w-0 rounded-xl border px-2.5 py-1.5 text-left ${x.v < 0.5 ? 'border-line opacity-40' : 'border-line'} ${x.rest && rest ? 'ring-2 ring-fg' : ''}`}>
              <div className="flex items-baseline justify-between gap-2 text-xs font-bold"><span className="flex min-w-0 items-center truncate"><span className="mr-1.5 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: x.c }} />{x.l}{x.rest && t.rest.counts.length ? ' ▾' : ''}</span><span className="shrink-0 font-black tabular-nums">{Math.round(x.v)}′</span></div>
              {x.d && <div className="truncate text-[10px] font-semibold text-muted">{x.d}</div>}
            </Tag>
          )
        })}
      </div>
      {rest && <div className="pop mt-2 flex flex-wrap gap-1.5">{t.rest.counts.map((c) => <span key={c.label} className="rounded-full bg-[#3FA7D6]/15 px-2.5 py-0.5 text-xs font-bold">{c.label} <b className="tabular-nums">{c.n}</b></span>)}</div>}
    </div>
  )
}
