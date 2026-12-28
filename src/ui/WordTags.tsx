import { LevelChip } from './LevelChip'
import { wordTag } from '../lib/wordTags'
import type { Word } from '../lib/types'

/** Level · test · theme of a word (lib/wordTags). `short` — the level and the test only (narrow lists). */
export function WordTags({ w, short = false, className = '' }: { w: Pick<Word, 'id' | 'pack' | 'level'>; short?: boolean; className?: string }) {
  const t = wordTag(w)
  if (!t.level && !t.test) return null
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
      <LevelChip level={t.level} />
      {t.test && <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${t.test === 'GAP' ? 'bg-fg text-bg' : 'border border-line'}`}>{t.test}{!short && t.topic ? ` · ${t.topic}` : ''}</span>}
    </span>
  )
}
