import { useMemo, useState } from 'react'
import { useSingleOpen } from '../../ui/singleOpen'
import { addDays, fmtUa } from '../../lib/dates'
import { getWeeks, type Week } from '../../lib/program'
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

/* Four kinds of work, in colours of the school palette (orange, matcha and their shades). */
export const KINDS = [
  { id: 'tasks', label: 'Завдання', color: '#fa841a' },
  { id: 'words', label: 'Слова', color: '#d6df9f' },
  { id: 'theory', label: 'Теорія й секретики', color: '#f6c08c' },
  { id: 'games', label: 'Ігри', color: '#8fa35a' },
] as const
type Kind = (typeof KINDS)[number]['id']
const COLOR = Object.fromEntries(KINDS.map((k) => [k.id, k.color])) as Record<Kind, string>
export const GAME_NAME: Record<string, string> = {
  match: 'Match Rush', rush: 'Match Rush', speed: '60-Second Panic', panic: '60-Second Panic', type: 'Spell Check', spell: 'Spell Check',
  sorter: 'Swipe Sort', swipe: 'Swipe Sort', snow: 'Word Snow', shuffle: 'Suffix Shuffle', radio: 'Radio Static', builder: 'Word builder',
}

const kindMin = (t: TimeSplit): Record<Kind, number> => ({ tasks: t.long.min + t.short.min + t.rest.min, words: t.words.min, theory: t.theory.min, games: t.games.min })

/** 95 → “1 год 35 хв”, 35 → “35 хв”: the same everywhere */
export const fmtMin = (m: number) => { const r = Math.round(m); return r >= 60 ? `${Math.floor(r / 60)} год${r % 60 ? ` ${r % 60} хв` : ''}` : `${r} хв` }

const SECTIONS = [
  { id: 'listening', label: 'Listening', only: (k: string) => k === 'en_listening' },
  { id: 'reading', label: 'Reading', only: (k: string) => k === 'en_long_text' || k === 'en_short_texts' },
  { id: 'uoe', label: 'Use of English', only: (k: string) => k.startsWith('grammar:') || k === 'en_gap_text' || k === 'en_sentence_gap' || k === 'en_word_formation' },
  { id: 'gapv', label: 'GAP · Verbal', only: (k: string) => GAP_VERBAL.has(k) },
  { id: 'gapa', label: 'GAP · Analytical', only: (k: string) => k.startsWith('gap_') && !GAP_VERBAL.has(k) },
] as const
const GAP_VERBAL = new Set(['gap_sentence_completion', 'gap_analogies', 'gap_syn_ant', 'gap_odd_part', 'gap_short_texts', 'gap_long_text'])

/** The programme weeks up to now (current first in the switcher's default). */
function useWeeks(data: StudentData, today: string) {
  return useMemo(() => {
    const ws = getWeeks(data.settings.attempt2).filter((w) => w.start <= today)
    return ws.length ? ws : getWeeks(data.settings.attempt2).slice(0, 1)
  }, [data.settings.attempt2, today])
}
const weekName = (w: Week) => (w.n === 0 ? 'Exam' : `Week ${w.n}`)

/** only='activity': just the time card (in the path card's “Активність” window) */
export default function Activity({ data, today, only }: { data: StudentData; today: string; days?: number; only?: 'activity' }) {
  const weeks = useWeeks(data, today)
  const [wi, setWi] = useState(weeks.length - 1)
  const w = weeks[Math.min(wi, weeks.length - 1)]
  const end = w.end < today ? w.end : today
  const list = useMemo(() => { const out: string[] = []; for (let d = w.start; d <= w.end; d = addDays(d, 1)) out.push(d); return out }, [w])
  const per = useMemo(() => list.map((d) => {
    const t = timeSplit(data, d, d)
    return { d, t, k: kindMin(t), fresh: newWordsOn(data.logs, d), games: data.games.filter((g) => g.day === d), future: d > today }
  }), [list, data, today])
  const period = useMemo(() => timeSplit(data, w.start, end), [data, w, end])
  const max = Math.max(30, ...per.map((p) => p.t.total))
  const [sel, setSel, box] = useSingleOpen<string | null>(null)
  const day = per.find((p) => p.d === sel)
  const activeDays = per.filter((p) => p.t.total > 0)
  const avg = activeDays.length ? period.total / activeDays.length : 0
  const best = [...per].sort((a, b) => b.t.total - a.t.total)[0]
  const wd = (d: string) => ['нд', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(d + 'T12:00:00').getDay()]

  return (
    <div ref={box} className={only ? '' : 'grid grid-cols-1 items-start gap-4 xl:grid-cols-2'}>
    <Card className="flex flex-col gap-5">
      <div id="activity" className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-title text-xl">Активність</div>
        <WeekSwitch weeks={weeks} i={Math.min(wi, weeks.length - 1)} set={(k) => { setWi(k); setSel(null) }} />
      </div>

      {/* three numbers */}
      <div className="grid grid-cols-3 gap-2">
        <Kpi v={fmtMin(period.total)} l={`за ${weekName(w).toLowerCase()}`} />
        <Kpi v={fmtMin(avg)} l={`в середньому · ${activeDays.length} акт. дн.`} />
        <Kpi v={best && best.t.total ? fmtMin(best.t.total) : '—'} l={best && best.t.total ? `найбільше · ${wd(best.d)} ${best.d.slice(8)}` : 'найбільше'} />
      </div>

      {/* time per day by kind; the dashed line is her average */}
      <div>
        <div className="relative">
          {avg > 0 && <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-dashed border-fg/40" style={{ bottom: `calc(${(avg / max) * 10}rem + 2.1rem)` }} title={`в середньому ${fmtMin(avg)}`} />}
          <div className="flex items-end gap-1 md:gap-1.5">
            {per.map((p) => (
              <button key={p.d} disabled={p.future} onClick={() => setSel(sel === p.d ? null : p.d)} className={`group flex min-w-0 flex-1 flex-col items-center gap-1 ${p.future ? 'opacity-40' : ''}`} title={`${fmtUa(p.d)} · ${fmtMin(p.t.total)}`}>
                <span className={`min-h-7 text-center text-[11px] font-black leading-tight tabular-nums ${p.t.total ? '' : 'opacity-0'}`}>{fmtMin(p.t.total)}</span>
                <div className={`flex h-40 w-full flex-col-reverse gap-px overflow-hidden rounded-t-md transition group-hover:opacity-80 ${sel === p.d ? 'ring-2 ring-orange ring-offset-2 ring-offset-card' : ''}`}>
                  {p.t.total === 0 ? <div className="h-1 w-full rounded bg-grey-200 dark:bg-ink-800" />
                    : KINDS.map((k) => p.k[k.id] > 0.3 && <div key={k.id} style={{ height: `${Math.max(3, (p.k[k.id] / max) * 100)}%`, background: k.color }} />)}
                </div>
                <div className={`text-[11px] font-bold leading-tight ${p.d === today ? 'text-accent' : 'text-muted'}`}>{wd(p.d)} {p.d.slice(8)}</div>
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
          <span>{day ? `${wd(day.d)}, ${fmtUa(day.d)}` : weekName(w)}</span>
          {day && <button className="text-xs font-bold text-muted underline" onClick={() => setSel(null)}>увесь тиждень</button>}
        </div>
        <SplitView t={day ? day.t : period} games={day ? day.games : data.games.filter((g) => g.day >= w.start && g.day <= end)} />
      </div>

    </Card>
    {/* how well: sections of the test, coloured; by week or the whole course — next to the time, as on her Today */}
    {!only && <Card><Sections data={data} weeks={weeks} /></Card>}
    </div>
  )
}

/** ‹ Week 2 › — the programme weeks, one at a time. */
function WeekSwitch({ weeks, i, set, all, setAll }: { weeks: Week[]; i: number; set: (i: number) => void; all?: boolean; setAll?: (v: boolean) => void }) {
  const w = weeks[i]
  return (
    <div className="flex items-center gap-1 text-xs font-bold">
      <button onClick={() => { setAll?.(false); set(Math.max(0, i - 1)) }} disabled={!all && i <= 0} aria-label="Попередній тиждень" className="grid h-7 w-7 place-items-center rounded-full border border-line disabled:opacity-30">‹</button>
      <span className={`min-w-20 rounded-full px-2.5 py-1 text-center ${all ? 'text-muted' : 'bg-fg text-bg'}`} onClick={() => setAll?.(false)}>{weekName(w)}</span>
      <button onClick={() => { setAll?.(false); set(Math.min(weeks.length - 1, i + 1)) }} disabled={!all && i >= weeks.length - 1} aria-label="Наступний тиждень" className="grid h-7 w-7 place-items-center rounded-full border border-line disabled:opacity-30">›</button>
      {setAll && <button onClick={() => setAll(!all)} className={`ml-1 rounded-full px-2.5 py-1 ${all ? 'bg-fg text-bg' : 'border border-line text-muted'}`}>весь курс</button>}
    </div>
  )
}

const Kpi = ({ v, l }: { v: string; l: string }) => (
  <div className="min-w-0 rounded-2xl bg-grey-200/60 px-2.5 py-2 dark:bg-ink-800"><div className="text-sm font-black leading-tight tabular-nums sm:text-lg md:text-xl">{v}</div><div className="mt-0.5 text-[9px] font-bold uppercase leading-tight tracking-wide text-muted sm:text-[10px]">{l}</div></div>
)

/** Accuracy by section of the test as coloured tiles; a tile opens its task types, a type opens its mistakes. */
function Sections({ data, weeks }: { data: StudentData; weeks: Week[] }) {
  const [open, setOpen, box] = useSingleOpen<string | null>(null)
  const [wi, setWi] = useState(weeks.length - 1)
  const [all, setAll] = useState(false)
  const w = weeks[Math.min(wi, weeks.length - 1)]
  const prev = wi > 0 ? weeks[wi - 1] : null
  const inW = (x: Week | null) => (a: { day: string }) => !!x && a.day >= x.start && a.day <= x.end
  const base = data.attempts.filter((a) => !a.item_id.startsWith('ww:') && !a.skipped)
  const at = all ? base : base.filter(inW(w))
  const before = all || !prev ? [] : base.filter(inW(prev))
  const gapOn = data.attempts.some((a) => statKey(a.item_id).startsWith('gap_'))
  const enOn = data.attempts.some((a) => !statKey(a.item_id).startsWith('gap_') && statKey(a.item_id) !== 'other')
  const acc = (xs: typeof base) => (xs.length ? xs.filter((a) => a.correct).length / xs.length : null)
  const tiles = SECTIONS.filter((x) => (x.id.startsWith('gap') ? gapOn : enOn)).map((x) => {
    const xs = at.filter((a) => x.only(statKey(a.item_id)))
    const ps = before.filter((a) => x.only(statKey(a.item_id)))
    return { ...x, n: xs.length, rv: xs.filter((a) => a.context === 'review').length, p: acc(xs), was: ps.length >= 5 ? acc(ps) : null }
  })
  const rated = tiles.filter((t) => t.p != null && t.n >= 5)
  const strong = rated.length > 1 ? [...rated].sort((a, b) => b.p! - a.p!)[0] : null
  const weak = rated.length > 1 ? [...rated].sort((a, b) => a.p! - b.p!)[0] : null
  const sel = tiles.find((t) => t.id === open)
  return (
    <div ref={box}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="h-title text-xl">Точність</span>
        <WeekSwitch weeks={weeks} i={Math.min(wi, weeks.length - 1)} set={setWi} all={all} setAll={setAll} />
      </div>
      <div className={`grid gap-2 grid-cols-2 md:grid-cols-3`}>
        {tiles.map((t) => {
          const d = t.p != null && t.was != null && t.n >= 5 ? Math.round((t.p - t.was) * 100) : null
          return (
            <button key={t.id} onClick={() => setOpen(open === t.id ? null : t.id)} aria-pressed={open === t.id}
              className={`relative rounded-2xl px-3 py-2.5 text-left transition hover:-translate-y-0.5 ${accTone(t.p)} ${open === t.id ? 'ring-2 ring-fg ring-offset-2 ring-offset-card' : ''}`}>
              <div className="text-xs font-black uppercase leading-tight tracking-wider opacity-70">{t.label}</div>
              <div className="flex items-baseline gap-2"><span className="h-display text-3xl tabular-nums">{t.p == null ? '—' : `${Math.round(t.p * 100)}%`}</span>{d != null && d !== 0 && <span className="text-xs font-black" title={`минулий тиждень: ${Math.round(t.was! * 100)}%`}>{d > 0 ? `▲ ${d}` : `▼ ${-d}`}</span>}</div>
              <div className="text-[11px] font-bold opacity-70">{t.n ? `${t.n} відп.${t.rv ? (t.rv === t.n ? ' · усі — «Підтягнути»' : ` · з них ${t.rv} — «Підтягнути»`) : ''}` : 'не було'}{t === strong ? ' · 💪 найсильніше' : t === weak && t.p! < 0.75 ? ' · ⚑ працювати' : ''}</div>
            </button>
          )
        })}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 text-[10px] font-semibold text-muted">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-matcha" />75%+ все ок</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-100" />50–74% нестабільно</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange" />&lt;50% працювати</span>
        {!all && prev && <span>▲▼ — зміна проти {weekName(prev).toLowerCase()}</span>}
        <span>«Підтягнути» — повтор старих помилок, не нові завдання тижня</span>
      </div>
      {sel && <div className="pop mt-3"><Accuracy key={sel.id + String(all) + w.n} data={data} from={all ? undefined : w.start} to={all ? undefined : w.end} only={sel.only} title={sel.label} compact /></div>}
    </div>
  )
}

/** Where the time went: one bar split by kind, then compact chips; “Завдання” opens into numbers. */
export function SplitView({ t, games }: { t: TimeSplit; games: Array<{ game: string; duration_s?: number }> }) {
  const [rest, setRest, box] = useSingleOpen(false)
  const texts = t.long.texts + t.short.texts
  const parts = [
    { c: COLOR.tasks, l: 'Завдання', v: t.long.min + t.short.min + t.rest.min, d: `${t.rest.counts.reduce((m, x) => m + x.n, 0)} відп.${texts ? ` · ${texts} текст.` : ''}`, rest: true },
    { c: COLOR.words, l: 'Слова', v: t.words.min, d: [t.words.cards > 0.5 && `картки ${fmtMin(t.words.cards)}`, t.words.workout > 0.5 && `воркаут ${fmtMin(t.words.workout)}`, t.words.builder > 0.5 && `builder ${fmtMin(t.words.builder)}`].filter(Boolean).join(' · ') },
    { c: COLOR.theory, l: 'Теорія й секретики', v: t.theory.min, d: t.theory.min > 0.5 ? `секретики ${fmtMin(t.theory.secrets)} · теорія ${fmtMin(t.theory.other)}` : '' },
    { c: COLOR.games, l: 'Ігри', v: t.games.min, d: games.length ? Object.entries(games.reduce((m, g) => ({ ...m, [GAME_NAME[g.game] ?? g.game]: (m[GAME_NAME[g.game] ?? g.game] ?? 0) + 1 }), {} as Record<string, number>)).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([n, k]) => `${n}${k > 1 ? ` ×${k}` : ''}`).join(', ') : '' },
  ]
  const sum = parts.reduce((m, x) => m + x.v, 0)
  if (sum < 0.5) return <p className="text-sm text-muted">Не займалася.</p>
  return (
    <div ref={box}>
      <div className="flex h-4 overflow-hidden rounded-full">
        {parts.filter((x) => x.v > 0.3).map((x) => <div key={x.l} style={{ width: `${(x.v / sum) * 100}%`, background: x.c }} title={`${x.l} · ${fmtMin(x.v)}`} />)}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {parts.map((x) => {
          const Tag = x.rest && (t.rest.counts.length || texts) ? 'button' : 'div'
          return (
            <Tag key={x.l} {...(Tag === 'button' ? { onClick: () => setRest(!rest) } : {})} className={`min-w-0 rounded-xl border px-2.5 py-1.5 text-left ${x.v < 0.5 ? 'border-line opacity-40' : 'border-line'} ${x.rest && rest ? 'ring-2 ring-fg' : ''}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs font-bold"><span className="flex min-w-0 items-center"><span className="mr-1.5 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: x.c }} />{x.l}{x.rest && (t.rest.counts.length || texts) ? ' ▾' : ''}</span><span className="font-black tabular-nums">{fmtMin(x.v)}</span></div>
              {x.d && <div className="text-[10px] font-semibold leading-snug text-muted">{x.d}</div>}
            </Tag>
          )
        })}
      </div>
      {rest && (
        <div className="pop mt-2 flex flex-wrap gap-1.5">
          {t.long.texts > 0 && <span className="rounded-full bg-orange/15 px-2.5 py-0.5 text-xs font-bold">Довгі тексти <b className="tabular-nums">{t.long.texts}</b> · {fmtMin(t.long.min)}</span>}
          {t.short.texts > 0 && <span className="rounded-full bg-orange/15 px-2.5 py-0.5 text-xs font-bold">Короткі тексти <b className="tabular-nums">{t.short.texts}</b> · {fmtMin(t.short.min)}</span>}
          {t.rest.counts.map((c) => <span key={c.label} className="rounded-full bg-orange/15 px-2.5 py-0.5 text-xs font-bold">{c.label} <b className="tabular-nums">{c.n}</b></span>)}
        </div>
      )}
    </div>
  )
}
