import { useMemo, useState } from 'react'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { GRAMMAR } from '../../content/grammar'
import { mcqById, wfById, statKey, LETTERS } from '../../lib/items'
import { latestByItem } from '../../lib/practice'
import { TASK_TYPES, typeById, type Exam } from '../../lib/taskTypes'
import { getWeeks } from '../../lib/program'
import { fmtUa } from '../../lib/dates'
import { Card, Pill } from '../../ui/kit'
import ItemReview from './ItemReview'
import type { StudentData } from './useStudentData'
import type { ItemAttempt } from '../../lib/types'

const label = (key: string) => {
  if (key.startsWith('grammar:')) { const g = GRAMMAR.find((x) => x.id === key.slice(8)); return `Граматика · ${g?.title ?? key}` }
  const t = typeById(key)
  return t ? `${t.exam === 'gap' ? 'GAP' : 'Англ.'} · ${t.ua}` : key
}

interface Row { n: number; c: number; w: number; s: number; blind: number }
const acc = (r: Row) => (r.c + r.w ? r.c / (r.c + r.w) : null)

export default function Practice({ data, today }: { data: StudentData; today: string }) {
  const [week, setWeek] = useState<number | null>(null)
  const [exam, setExam] = useState<Exam>('en')
  const [open, setOpen] = useState<ItemAttempt | null>(null)
  const [hideFixed, setHideFixed] = useState(true)
  const [more, setMore] = useState<Set<string>>(new Set())
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set())

  // weeks by calendar: which mistakes she made in which week
  const weeks = getWeeks(data.settings.attempt2).filter((w) => w.n >= 1 && w.start <= today)
  const range = week == null ? null : weeks.find((w) => w.n === week)
  const a = useMemo(() => (range ? data.attempts.filter((x) => x.day >= range.start && x.day <= range.end) : data.attempts), [data.attempts, range])

  const stats = useMemo(() => {
    const m = new Map<string, Row>()
    for (const x of a) {
      const k = statKey(x.item_id)
      const r = m.get(k) ?? { n: 0, c: 0, w: 0, s: 0, blind: 0 }
      r.n++
      if (x.skipped) r.s++; else if (x.correct) r.c++; else r.w++
      if (!x.skipped && x.eliminated === 0 && !k.startsWith('grammar') && k !== 'en_word_formation') r.blind++
      m.set(k, r)
    }
    return m
  }, [a])

  // weakest first; types without answers at the end
  const bars = TASK_TYPES.filter((t) => t.exam === exam).map((t) => ({ t, r: stats.get(t.id) }))
    .sort((x, y) => (x.r && acc(x.r) != null ? acc(x.r)! : 2) - (y.r && acc(y.r) != null ? acc(y.r)! : 2))
  const grammarRows = [...stats.entries()].filter(([k]) => k.startsWith('grammar:'))

  const lastAll = latestByItem(data.attempts)
  const mistakes = [...a].filter((x) => !x.correct).sort((p, q) => q.created_at.localeCompare(p.created_at))
  // one row per item (the latest wrong answer), grouped by task type
  const shown = mistakes.filter((x, i) => mistakes.findIndex((y) => y.item_id === x.item_id) === i)
    .filter((x) => !hideFixed || !lastAll.get(x.item_id)?.correct)
    .sort((p, q) => q.created_at.localeCompare(p.created_at))
  const groups = [...shown.reduce((m, x) => { const k = statKey(x.item_id); m.set(k, [...(m.get(k) ?? []), x]); return m }, new Map<string, ItemAttempt[]>()).entries()]
    .sort((p, q) => q[1].length - p[1].length)

  if (!data.attemptsReady) {
    return <Card tone="orange">Таблицю вправ ще не створено в Supabase. Запустіть SQL з файлу <b>supabase/migrations/002_stage2.sql</b> — після цього тут з’явиться статистика. Сашині відповіді не губляться: вони чекають на її пристрої.</Card>
  }

  return (
    <div className="flex flex-col gap-4">
      {/* week filter */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-bold uppercase tracking-wider text-muted">Період</span>
        {[null, ...weeks.map((w) => w.n)].map((n) => (
          <button key={n ?? 'all'} onClick={() => setWeek(n)} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${week === n ? 'bg-fg text-bg' : 'border border-line'}`}>
            {n == null ? 'All weeks' : `Week ${n}`}
          </button>
        ))}
        {range && <span className="text-xs font-semibold text-muted">{fmtUa(range.start)} – {fmtUa(range.end)} · {a.length} відповідей</span>}
      </div>

      {/* weak spots */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="h-title text-xl">Точність за типами завдань</div>
            <p className="text-xs text-muted">Що вже вдається, а що ні — від найслабшого до найсильнішого. Точність = правильні / (правильні + неправильні).</p>
          </div>
          <div className="inline-flex rounded-full border border-line p-1 text-sm font-bold">
            {(['en', 'gap'] as const).map((e) => <button key={e} onClick={() => setExam(e)} className={`rounded-full px-4 py-1.5 ${exam === e ? 'bg-fg text-bg' : ''}`}>{e === 'en' ? 'English' : 'GAP'}</button>)}
          </div>
        </div>
        <ul className="mt-4 flex flex-col gap-2.5">
          {bars.filter(({ r }) => r && acc(r) != null).map(({ t, r }) => {
            const p = r ? acc(r) : null
            return (
              <li key={t.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm md:grid-cols-[minmax(0,13rem)_1fr_auto]">
                <span className="truncate font-bold" title={t.ua}>{t.ua}</span>
                <span className="relative order-last col-span-2 h-3 overflow-hidden rounded-full bg-grey-200 md:order-none md:col-span-1 md:h-4 dark:bg-ink-800">
                  {p != null && <span className={`absolute inset-y-0 left-0 rounded-full ${p < 0.5 ? 'bg-orange' : p < 0.75 ? 'bg-orange/50' : 'bg-matcha'}`} style={{ width: `${Math.max(3, p * 100)}%` }} />}
                </span>
                <span className="text-right text-xs font-semibold tabular-nums md:w-48">
                  {p == null ? <span className="text-muted">{r?.s ? `${r.s} пропусків` : 'ще не тренувала'}</span>
                    : <><b className="text-sm">{Math.round(p * 100)}%</b> · {r!.n} відп.{r!.s ? ` · ${r!.s} проп.` : ''}{r!.blind ? ` · ${r!.blind} без викреслювання` : ''}{r!.c + r!.w < 5 ? <span className="text-muted"> · мало даних</span> : ''}</>}
                </span>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold text-muted">
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-matcha" />75 % і вище — вдається</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange/50" />50–74 % — ще нестабільно</span>
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange" />нижче 50 % — потрібна увага</span>
          <span>«без викреслювання» — відповідала, нічого не викресливши (стратегія штрафів)</span>
        </div>
        {bars.some(({ r }) => !r || acc(r) == null) && (
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">Ще не тренувала</div>
            <div className="flex flex-wrap gap-1.5">{bars.filter(({ r }) => !r || acc(r) == null).map(({ t, r }) => <span key={t.id} className="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold">{t.ua}{r?.s ? ` · ${r.s} проп.` : ''}</span>)}</div>
          </div>
        )}
        {exam === 'en' && grammarRows.length > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Граматика за темами</div>
            <div className="flex flex-wrap gap-2">
              {grammarRows.map(([k, r]) => { const p = acc(r); return <span key={k} className={`rounded-full px-3 py-1 text-xs font-bold ${p == null ? 'border border-line' : p < 0.5 ? 'bg-orange text-ink' : p < 0.75 ? 'border-2 border-orange' : 'bg-matcha text-ink'}`}>{label(k).replace('Граматика · ', '')} · {p == null ? '—' : `${Math.round(p * 100)}%`}</span> })}
            </div>
          </div>
        )}
      </Card>

      {/* mistakes */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="h-title text-xl">Помилки й пропуски{range ? ` · week ${range.n}` : ''} · {shown.length}</div>
            <p className="text-xs text-muted">Згруповано за темами, найбільше помилок — зверху. Натисніть на тему, щоб побачити завдання; на завдання — щоб відкрити його з відповіддю й поясненням.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={hideFixed} onChange={(e) => setHideFixed(e.target.checked)} className="h-4 w-4 accent-[#FA841A]" />Сховати виправлені</label>
        </div>
        {shown.length === 0 ? <p className="mt-3 text-sm text-muted">Порожньо.</p> : (
          <div className="mt-3 flex flex-col gap-2">
            {groups.map(([k, list], gi) => {
              const isOpen = openGroups.has(k)
              const hot = gi === 0 && list.length >= 3
              return (
                <div key={k} className={`overflow-hidden rounded-2xl ${hot ? 'bg-orange text-ink' : 'border border-line'}`}>
                  <button onClick={() => setOpenGroups(new Set(isOpen ? [...openGroups].filter((x) => x !== k) : [...openGroups, k]))} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
                    <span className="min-w-0">
                      <span className="block font-bold">{label(k)}</span>
                      {hot && <span className="text-xs font-semibold opacity-80">тут найбільше помилок — варто почати з цього</span>}
                    </span>
                    <span className="flex shrink-0 items-center gap-2"><span className="h-display text-2xl tabular-nums">{list.length}</span><span className="text-sm">{isOpen ? '▴' : '▾'}</span></span>
                  </button>
                  {isOpen && (
                    <div className="bg-card px-4 pb-2 text-fg">
                      <ul className="divide-y divide-line">
                        {list.slice(0, more.has(k) ? undefined : 8).map((x) => <MistakeRow key={x.id} x={x} fixed={!!lastAll.get(x.item_id)?.correct} onOpen={() => setOpen(x)} />)}
                      </ul>
                      {list.length > 8 && !more.has(k) && <button onClick={() => setMore(new Set([...more, k]))} className="my-2 text-xs font-bold underline">Показати всі {list.length}</button>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(WF_GROUPS) as WfGroup[]).map((g) => {
          const ids = WF_ITEMS.filter((w) => w.group === g).map((w) => w.id)
          const seen = ids.filter((id) => lastAll.has(id))
          const right = seen.filter((id) => lastAll.get(id)!.correct).length
          return (
            <Card key={g}>
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Словотвір · week {WF_GROUPS[g].week}</div>
              <div className="h-title text-lg">{WF_GROUPS[g].ua}</div>
              <div className="mt-2 text-sm"><b>{right}</b>/{ids.length} засвоєно · {seen.length} спробувала</div>
            </Card>
          )
        })}
      </div>

      {open && <ItemReview attempt={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function MistakeRow({ x, fixed, onOpen }: { x: ItemAttempt; fixed: boolean; onOpen: () => void }) {
  const w = wfById(x.item_id)
  const m = mcqById(x.item_id)
  const text = w ? `${w.base} → ?` : m ? (m.passage?.parts ? `${m.passage.title ?? 'Текст'} · зайва частина` : `${m.passage?.title ? `${m.passage.title} · ` : ''}${m.stem.replace(/\*\*/g, '')}`) : x.item_id
  const chosen = w ? (x.answer || '') : m && !x.skipped ? LETTERS[Number(x.answer.split('|')[0])] : ''
  const right = w ? w.answers[0] : m ? LETTERS[m.answer] : ''
  return (
    <li>
      <button onClick={onOpen} className="block w-full py-2.5 text-left hover:bg-grey-200/40 dark:hover:bg-ink-800/60">
        <div className="line-clamp-2 text-sm">{text}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {x.skipped || !chosen ? <span className="rounded-full border border-line px-2 py-0.5">пропуск</span> : <span className="rounded-full bg-orange px-2 py-0.5 text-ink">✗ {chosen}</span>}
          <span className="rounded-full bg-matcha px-2 py-0.5 text-ink">✓ {right}</span>
          {x.eliminated != null && m && <span className="rounded-full border border-line px-2 py-0.5">викреслено {x.eliminated}</span>}
          {fixed && <span className="rounded-full bg-fg px-2 py-0.5 text-bg">виправлено пізніше</span>}
          <span className="ml-auto font-semibold text-muted">{fmtUa(x.day)}</span>
        </div>
      </button>
    </li>
  )
}
