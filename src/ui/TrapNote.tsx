import { Link } from 'react-router-dom'
import { trapCard } from '../content/trapCatalog'
import type { McqItem } from '../lib/items'

/* After a wrong answer (Reading, Listening, Use of English, GAP): which trap the chosen option was, in one line,
   plus a precise word for the sub-case. The full list is one tap away (/train/traps). */

const FINE: Record<string, string> = {
  'ex:may': 'Тут обережне «може / можливо» перетворилося на «точно».',
  'wd:num': 'Перевір число, час чи дату — саме вони тут інші.',
  'nm:advice': 'З результату дослідження зробили пораду — а порад у тексті не було.',
  'nm:scope': 'Варіант говорить ширше, ніж текст (усі, більшість, скрізь).',
  'ws:old': 'Це стара думка («раніше вважали…»), яку текст виправляє.',
}

export const trapOf = (item: McqItem, chosen: number | null | undefined) => (chosen == null || chosen === item.answer ? null : item.traps?.[chosen] ?? null)

export default function TrapNote({ item, chosen }: { item: McqItem; chosen: number | null | undefined }) {
  const tag = trapOf(item, chosen)
  if (!tag) return null
  const ui = trapCard(tag, item.type)
  if (!ui) return null
  return (
    <div className="rounded-2xl border-2 border-orange bg-orange-100/40 p-3 text-sm text-fg dark:bg-orange/10" lang="uk">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[11px] font-black uppercase tracking-wider text-accent">Пастка · {ui.en}</span>
        <Link to={`/train/traps?s=${ui.section}`} className="text-xs font-bold underline">усі пастки →</Link>
      </div>
      <p className="mt-1 font-semibold">{FINE[tag] ?? ui.ua}</p>
      <p className="mt-0.5 text-xs text-muted">{ui.hunt}</p>
    </div>
  )
}
