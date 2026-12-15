import { useMemo, useState } from 'react'
import { useSingleOpen } from '../../ui/singleOpen'
import { mcqById, wfById, statKey, LETTERS } from '../../lib/items'
import { latestByItem } from '../../lib/practice'
import { labelOf } from '../../lib/insights'
import { fmtUa } from '../../lib/dates'
import ItemReview from './ItemReview'
import type { StudentData } from './useStudentData'
import type { ItemAttempt } from '../../lib/types'

/* Accuracy by task type and the mistakes behind it, in one list:
   a row = a type (weakest first); a tap opens its mistakes; a mistake opens the task with her answer and the key. */

/** the colour system: matcha — fine, light orange — unstable, orange — needs work, grey — no data */
export const accTone = (p: number | null) => (p == null ? 'bg-grey-200 text-muted dark:bg-ink-800' : p >= 0.75 ? 'bg-matcha text-ink' : p >= 0.5 ? 'bg-orange-100 text-ink' : 'bg-orange text-ink')

interface Row { key: string; n: number; c: number; w: number; s: number; blind: number; rv: number }
const accOf = (r: Row) => (r.c + r.w ? r.c / (r.c + r.w) : null)

export default function Accuracy({ data, from, to, only, title = 'Точність і помилки', compact = false }: { data: StudentData; from?: string; to?: string; only?: (key: string) => boolean; title?: string; compact?: boolean }) {
  const [openKey, setOpenKey, box] = useSingleOpen<string | null>(null)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const [hideFixed, setHideFixed] = useState(true)
  const lastAll = useMemo(() => latestByItem(data.attempts), [data.attempts])
  const at = useMemo(() => data.attempts.filter((a) => !a.item_id.startsWith('ww:') && (!from || a.day >= from) && (!to || a.day <= to) && (!only || only(statKey(a.item_id)))), [data.attempts, from, to, only])

  const rows = useMemo(() => {
    const m = new Map<string, Row>()
    for (const x of at) {
      const k = statKey(x.item_id)
      if (k === 'other') continue
      const r = m.get(k) ?? { key: k, n: 0, c: 0, w: 0, s: 0, blind: 0, rv: 0 }
      r.n++
      if (x.context === 'review') r.rv++
      if (x.skipped) r.s++; else if (x.correct) r.c++; else r.w++
      if (!x.skipped && !x.correct && x.eliminated === 0 && !k.startsWith('grammar') && k !== 'en_word_formation') r.blind++
      m.set(k, r)
    }
    return [...m.values()].sort((a, b) => (accOf(a) ?? 2) - (accOf(b) ?? 2))
  }, [at])

  const mistakesOf = (k: string) => {
    const xs = at.filter((x) => statKey(x.item_id) === k && !x.correct).sort((p, q) => q.created_at.localeCompare(p.created_at))
    return xs.filter((x, i) => xs.findIndex((y) => y.item_id === x.item_id) === i).filter((x) => !hideFixed || !lastAll.get(x.item_id)?.correct)
  }

  if (!rows.length) return <div><div className="h-title text-lg">{title}</div><p className="mt-1 text-sm text-muted">За цей період завдань не було.</p></div>
  return (
    <div ref={box}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="h-title text-lg">{title}</div>
        <label className="flex items-center gap-2 text-xs font-bold"><input type="checkbox" checked={hideFixed} onChange={(e) => setHideFixed(e.target.checked)} className="h-4 w-4 accent-[#FA841A]" />сховати виправлені</label>
      </div>
      {!compact && <p className="text-xs text-muted">Від найслабшого. Натисніть на рядок — побачите помилки; на помилку — саме завдання з її відповіддю.</p>}
      <ul className="mt-3 flex flex-col gap-1.5">
        {rows.map((r) => {
          const p = accOf(r)
          const open = openKey === r.key
          const ms = open ? mistakesOf(r.key) : []
          return (
            <li key={r.key} className={`rounded-2xl border ${open ? 'border-fg/40' : 'border-line'}`}>
              <button onClick={() => setOpenKey(open ? null : r.key)} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 px-3 py-2 text-left text-sm md:grid-cols-[minmax(0,14rem)_1fr_auto]">
                <span className="truncate font-bold">{labelOf(r.key)}</span>
                <span className="relative order-last col-span-2 h-2.5 overflow-hidden rounded-full bg-grey-200 md:order-none md:col-span-1 dark:bg-ink-800">
                  {p != null && <span className={`absolute inset-y-0 left-0 rounded-full ${p < 0.5 ? 'bg-orange' : p < 0.75 ? 'bg-orange/50' : 'bg-matcha'}`} style={{ width: `${Math.max(3, p * 100)}%` }} />}
                </span>
                <span className="flex items-center justify-end gap-2 text-xs font-semibold tabular-nums">
                  <span className="text-muted">{r.c ? `${r.c} ✓ ` : ''}{r.w ? `${r.w} ✗` : ''}{r.s ? ` ${r.s} проп.` : ''}{r.rv ? ` · ${r.rv === r.n ? 'усе' : r.rv} з «Підтягнути»` : ''}</span>
                  <span className={`min-w-12 rounded-full px-2 py-0.5 text-center text-sm font-black ${accTone(p)}`}>{p == null ? '—' : `${Math.round(p * 100)}%`}</span>
                  <span className="text-muted">{open ? '▴' : '▾'}</span>
                </span>
              </button>
              {open && (
                <div className="border-t border-line px-3 pb-2">
                  {r.blind > 0 && <p className="pt-2 text-xs text-muted">{r.blind} з помилок — без жодного викресленого варіанта.</p>}
                  {ms.length === 0 ? <p className="py-2 text-xs text-muted">Помилок {hideFixed ? 'без виправлення ' : ''}немає.</p> : (
                    <ul className="divide-y divide-line">{ms.slice(0, 20).map((x) => <MistakeRow key={x.id} x={x} fixed={!!lastAll.get(x.item_id)?.correct} onOpen={() => setReview(x)} />)}</ul>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </div>
  )
}

export function MistakeRow({ x, fixed, onOpen }: { x: ItemAttempt; fixed: boolean; onOpen: () => void }) {
  const w = wfById(x.item_id)
  const m = mcqById(x.item_id)
  const text = w ? w.sentence.replace('___', `___ (${w.base})`) : m ? (m.passage?.parts ? `${m.passage.title ?? 'Текст'} · зайва частина` : `${m.passage?.title || m.audio?.title ? `${m.passage?.title || m.audio?.title} · ` : ''}${m.stem.replace(/\*\*/g, '')}`) : x.item_id
  const chosen = w ? (x.answer || '') : m && !x.skipped ? m.options[Number(x.answer.split('|')[0])] ?? LETTERS[Number(x.answer.split('|')[0])] : ''
  const right = w ? w.answers[0] : m ? m.options[m.answer] : ''
  return (
    <li>
      <button onClick={onOpen} className="block w-full py-2 text-left hover:bg-grey-200/40 dark:hover:bg-ink-800/60">
        <div className="line-clamp-2 text-sm">{text}</div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-bold">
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
