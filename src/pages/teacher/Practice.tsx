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
            {n == null ? 'Усі тижні' : `Тиждень ${n}`}
          </button>
        ))}
        {range && <span className="text-xs font-semibold text-muted">{fmtUa(range.start)} – {fmtUa(range.end)} · {a.length} відповідей</span>}
      </div>

      {/* weak spots */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="h-title text-xl">Слабкі місця</div>
            <p className="text-xs text-muted">Точність = правильні / (правильні + неправильні), від найгіршого. Сліпі = відповідь без жодного викресленого варіанта.</p>
          </div>
          <div className="inline-flex rounded-full border border-line p-1 text-sm font-bold">
            {(['en', 'gap'] as const).map((e) => <button key={e} onClick={() => setExam(e)} className={`rounded-full px-4 py-1.5 ${exam === e ? 'bg-fg text-bg' : ''}`}>{e === 'en' ? 'English' : 'GAP'}</button>)}
          </div>
        </div>
        <ul className="mt-4 flex flex-col gap-2.5">
          {bars.map(({ t, r }) => {
            const p = r ? acc(r) : null
            return (
              <li key={t.id} className="grid grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="truncate font-bold" title={t.ua}>{t.ua}</span>
                <span className="relative h-4 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800">
                  {p != null && <span className={`absolute inset-y-0 left-0 rounded-full ${p < 0.5 ? 'bg-orange' : p < 0.75 ? 'bg-orange/50' : 'bg-matcha'}`} style={{ width: `${Math.max(3, p * 100)}%` }} />}
                </span>
                <span className="w-44 text-right text-xs font-semibold tabular-nums">
                  {p == null ? <span className="text-muted">{r?.s ? `${r.s} пропусків` : 'ще не тренувала'}</span>
                    : <><b className="text-sm">{Math.round(p * 100)}%</b> · {r!.n} відп.{r!.s ? ` · ${r!.s} проп.` : ''}{r!.blind ? ` · ${r!.blind} сліпих` : ''}</>}
                </span>
              </li>
            )
          })}
        </ul>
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
        <div className="h-title text-xl">Помилки й пропуски{range ? ` · тиждень ${range.n}` : ''} · {mistakes.length}</div>
        <p className="text-xs text-muted">Натисніть на рядок — відкриється сама вправа: що обрала, скільки викреслила, правильна відповідь і пояснення. «Виправлено» = пізніше відповіла правильно.</p>
        {mistakes.length === 0 ? <p className="mt-3 text-sm text-muted">Порожньо.</p> : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {mistakes.slice(0, 80).map((x) => {
              const w = wfById(x.item_id)
              const m = mcqById(x.item_id)
              const fixed = lastAll.get(x.item_id)?.correct
              return (
                <li key={x.id}>
                  <button onClick={() => setOpen(x)} className="flex w-full flex-wrap items-baseline justify-between gap-2 py-2.5 text-left hover:bg-grey-200/40 dark:hover:bg-ink-800/60">
                    <div className="min-w-0 flex-1">
                      {w && <><b>{w.base}</b> → {w.answers[0]} <span className="text-muted">· відповідь: {x.answer ? <s>{x.answer}</s> : 'порожньо'}</span></>}
                      {m && <><span>{m.passage?.title ? `${m.passage.title} · ` : ''}{m.passage?.parts ? 'Зайва частина' : m.stem.replace(/\*\*/g, '').slice(0, 90)}{!m.passage?.parts && m.stem.length > 90 ? '…' : ''}</span> <span className="text-muted">· правильна {LETTERS[m.answer]}, відповідь: {x.skipped ? 'пропуск' : LETTERS[Number(x.answer.split('|')[0])]}{x.eliminated != null && ` · викреслено ${x.eliminated}`}</span></>}
                      {!w && !m && <span className="text-muted">{x.item_id}</span>}
                    </div>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {fixed && <span className="rounded-full bg-matcha px-2 py-0.5 text-[11px] font-black text-ink">✓ виправлено</span>}
                      <Pill>{label(statKey(x.item_id)).replace('Англ. · ', '')} · {fmtUa(x.day)}</Pill>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(WF_GROUPS) as WfGroup[]).map((g) => {
          const ids = WF_ITEMS.filter((w) => w.group === g).map((w) => w.id)
          const seen = ids.filter((id) => lastAll.has(id))
          const right = seen.filter((id) => lastAll.get(id)!.correct).length
          return (
            <Card key={g}>
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Словотвір · тиждень {WF_GROUPS[g].week}</div>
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
