import { useState } from 'react'
import { useSingleOpen } from '../../ui/singleOpen'
import { trapStats } from '../../lib/insights'
import { TRAP_SECTIONS, type TrapSection } from '../../content/trapCatalog'
import { latestByItem } from '../../lib/practice'
import { accTone } from './Accuracy'
import { MistakeRow } from './Accuracy'
import ItemReview from './ItemReview'
import type { ItemAttempt } from '../../lib/types'

/* The traps of one section as tiles: how often each was in front of her and how often she chose it.
   Colour = how well she resists it (the same scale as accuracy). A tile opens the answers where she fell for it. */
export default function TrapGrid({ attempts, all, section = 'rl' }: { attempts: ItemAttempt[]; all: ItemAttempt[]; section?: TrapSection['id'] }) {
  const sec = TRAP_SECTIONS.find((x) => x.id === section)!
  const tip = (c: string) => sec.cards.find((x) => x.code === c)?.ua ?? ''
  const stats = trapStats(attempts.filter((a) => !a.skipped), section)
  const by = new Map(stats.map((s) => [s.code, s]))
  const [open, setOpen, box] = useSingleOpen<string | null>(null)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const last = latestByItem(all)
  const sel = open ? by.get(open) : null
  if (!stats.length) return null
  return (
    <div ref={box}>
      <div className="h-title text-lg">Пастки{section === 'rl' ? '' : ` · ${sec.title}`}</div>
      <p className="text-xs text-muted">Скільки разів пастка була серед варіантів і скільки разів учень її обрав. Колір — наскільки впевнено обходить.</p>
      <div className="mt-2 grid grid-cols-3 gap-1.5 md:grid-cols-5">
        {sec.cards.map(({ code: c, en }) => {
          const s = by.get(c)
          const resist = s && s.met >= 3 ? 1 - s.rate : null
          return (
            <button key={c} onClick={() => setOpen(open === c ? null : c)} disabled={!s?.fell} title={tip(c)}
              className={`rounded-xl px-2 py-1.5 text-left transition ${accTone(resist)} ${open === c ? 'ring-2 ring-fg ring-offset-1 ring-offset-card' : ''} ${s?.fell ? 'hover:-translate-y-0.5' : 'cursor-default'}`}>
              <div className="truncate text-[10px] font-black uppercase leading-tight">{en}</div>
              <div className="text-sm font-black tabular-nums">{s ? `${s.fell}/${s.met}` : '—'}</div>
            </button>
          )
        })}
      </div>
      {sel && (
        <div className="pop mt-2 rounded-2xl border border-line px-3 pb-2 pt-2 text-sm">
          <p className="text-muted">{tip(sel.code)}{sel.fine ? ` Найчастіше: ${sel.fine}.` : ''}</p>
          <ul className="divide-y divide-line">{sel.examples.slice(0, 10).map((a) => <MistakeRow key={a.id} x={a} fixed={!!last.get(a.item_id)?.correct} onOpen={() => setReview(a)} />)}</ul>
        </div>
      )}
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </div>
  )
}
