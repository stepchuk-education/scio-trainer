import { useMemo } from 'react'
import { dictFor, dictStatus, type Level } from '../../lib/dictionary'
import { readInfo } from '../../lib/info'
import type { StudentData } from './useStudentData'
import { Card } from '../../ui/kit'
import { LevelChip } from '../../ui/LevelChip'

/* The SCIO dictionary for the teacher: per level, how many words she knew (checked), learned, is still learning. */
export default function DictCard({ data }: { data: StudentData }) {
  const tests = readInfo(data.settings)?.tests ?? 'both'
  const entries = useMemo(() => dictFor(tests), [tests])
  const map = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const rows = (['B1', 'B2', 'C1', 'C2'] as Level[]).map((l) => {
    const xs = entries.filter((d) => d.level === l)
    const c = { l, total: xs.length, known: 0, learned: 0, notYet: 0 }
    for (const d of xs) { const s = dictStatus(d, map); if (s === 'known') c.known++; else if (s === 'learned') c.learned++; else if (s === 'not_yet') c.notYet++ }
    return c
  }).filter((r) => r.total)
  const started = rows.reduce((a, r) => a + r.known + r.learned + r.notYet, 0)
  return (
    <Card className="md:col-span-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="h-title text-xl">Слова за рівнями · база {entries.length}</div>
        <div className="text-xs font-semibold text-muted">«знає» — пройдено перевірку значення · {started ? `відкрито ${started}` : 'ще не відкривали'}</div>
      </div>
      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {rows.map((r) => (
          <li key={r.l} className="flex items-center gap-3">
            <LevelChip level={r.l} />
            <div className="flex h-3 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800">
              <div className="bg-fg" style={{ width: `${(r.known / r.total) * 100}%` }} />
              <div className="bg-matcha" style={{ width: `${(r.learned / r.total) * 100}%` }} />
              <div className="bg-orange" style={{ width: `${(r.notYet / r.total) * 100}%` }} />
            </div>
            <span className="w-44 shrink-0 text-right text-xs font-semibold tabular-nums text-muted">знає {r.known} · вивч. {r.learned} · вчить {r.notYet} / {r.total}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
