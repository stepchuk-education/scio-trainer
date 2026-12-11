import { useState } from 'react'
import { trapStats } from '../../lib/insights'
import { TRAP_UI, type TrapCode } from '../../content/traps'
import { latestByItem } from '../../lib/practice'
import { accTone } from './Accuracy'
import { MistakeRow } from './Accuracy'
import ItemReview from './ItemReview'
import type { ItemAttempt } from '../../lib/types'

/* The 9 traps as tiles: how often each was in front of her and how often she chose it.
   Colour = how well she resists it (the same scale as accuracy). A tile opens the answers where she fell for it. */
export default function TrapGrid({ attempts, all }: { attempts: ItemAttempt[]; all: ItemAttempt[] }) {
  const stats = trapStats(attempts.filter((a) => !a.skipped))
  const by = new Map(stats.map((s) => [s.code, s]))
  const [open, setOpen] = useState<TrapCode | null>(null)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const last = latestByItem(all)
  const sel = open ? by.get(open) : null
  if (!stats.length) return null
  return (
    <div>
      <div className="h-title text-lg">Пастки</div>
      <p className="text-xs text-muted">Скільки разів пастка була серед варіантів і скільки разів учень її обрав. Колір — наскільки впевнено обходить.</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5 md:grid-cols-9">
        {(Object.keys(TRAP_UI) as TrapCode[]).map((c) => {
          const s = by.get(c)
          const resist = s && s.met >= 3 ? 1 - s.rate : null
          return (
            <button key={c} onClick={() => setOpen(open === c ? null : c)} disabled={!s?.fell} title={TRAP_UI[c].tip}
              className={`rounded-xl px-2 py-1.5 text-left transition ${accTone(resist)} ${open === c ? 'ring-2 ring-fg ring-offset-1 ring-offset-card' : ''} ${s?.fell ? 'hover:-translate-y-0.5' : 'cursor-default'}`}>
              <div className="truncate text-[10px] font-black uppercase leading-tight">{TRAP_UI[c].en}</div>
              <div className="text-sm font-black tabular-nums">{s ? `${s.fell}/${s.met}` : '—'}</div>
            </button>
          )
        })}
      </div>
      {sel && (
        <div className="pop mt-2 rounded-2xl border border-line px-3 pb-2 pt-2 text-sm">
          <p className="text-muted">{TRAP_UI[sel.code].tip}{sel.fine ? ` Найчастіше: ${sel.fine}.` : ''}</p>
          <ul className="divide-y divide-line">{sel.examples.slice(0, 10).map((a) => <MistakeRow key={a.id} x={a} fixed={!!last.get(a.item_id)?.correct} onOpen={() => setReview(a)} />)}</ul>
        </div>
      )}
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </div>
  )
}
