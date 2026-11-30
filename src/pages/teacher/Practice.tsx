import { useMemo } from 'react'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { GRAMMAR } from '../../content/grammar'
import { mcqById, wfById, statKey, LETTERS } from '../../lib/items'
import { latestByItem, growthPoints } from '../../lib/practice'
import { typeById } from '../../lib/taskTypes'
import { fmtUa } from '../../lib/dates'
import { MCQ_ITEMS } from '../../lib/items'
import { Card, Pill } from '../../ui/kit'
import type { StudentData } from './useStudentData'

const label = (key: string) => {
  if (key.startsWith('grammar:')) { const g = GRAMMAR.find((x) => x.id === key.slice(8)); return `Граматика · ${g?.title ?? key}` }
  const t = typeById(key)
  return t ? `${t.exam === 'gap' ? 'GAP' : 'Англ.'} · ${t.ua}` : key
}

export default function Practice({ data, today }: { data: StudentData; today: string }) {
  const a = data.attempts
  const rows = useMemo(() => {
    const m = new Map<string, { n: number; c: number; w: number; s: number; blind: number; week: number }>()
    const weekAgo = new Date(Date.parse(today) - 6 * 86400000).toISOString().slice(0, 10)
    for (const x of a) {
      const k = statKey(x.item_id)
      const r = m.get(k) ?? { n: 0, c: 0, w: 0, s: 0, blind: 0, week: 0 }
      r.n++
      if (x.skipped) r.s++; else if (x.correct) r.c++; else r.w++
      if (!x.skipped && x.eliminated === 0 && !k.startsWith('grammar') && k !== 'en_word_formation') r.blind++
      if (x.day >= weekAgo) r.week++
      m.set(k, r)
    }
    return [...m.entries()].sort((p, q) => q[1].n - p[1].n)
  }, [a, today])

  const last = latestByItem(a)
  const gp = [...growthPoints(WF_ITEMS, a).map((i) => i.id), ...growthPoints(MCQ_ITEMS, a).map((i) => i.id)]
    .map((id) => last.get(id)!).sort((p, q) => q.created_at.localeCompare(p.created_at)).slice(0, 30)

  if (!data.attemptsReady) {
    return <Card tone="orange">Таблицю вправ ще не створено в Supabase. Запустіть SQL з файлу <b>supabase/migrations/002_item_attempts.sql</b> — після цього тут з’явиться статистика. Сашині відповіді не губляться: вони чекають на її пристрої.</Card>
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="overflow-x-auto">
        <div className="h-title text-xl">Точність за типами завдань</div>
        <p className="text-xs text-muted">Точність = правильні / (правильні + неправильні). Сліпе вгадування = відповідь без жодного викресленого варіанта (для типів тесту).</p>
        {rows.length === 0 ? <p className="mt-3 text-sm text-muted">Ще немає відповідей.</p> : (
          <table className="mt-3 w-full min-w-[38rem] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="py-2">Тип</th><th>Відп.</th><th>Пр.</th><th>Непр.</th><th>Проп.</th><th>Точність</th><th>Сліпі</th><th>За 7 днів</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map(([k, r]) => {
                const acc = r.c + r.w ? Math.round((r.c / (r.c + r.w)) * 100) : null
                return (
                  <tr key={k}><td className="py-2.5 font-bold">{label(k)}</td><td>{r.n}</td><td>{r.c}</td><td>{r.w}</td><td>{r.s}</td>
                    <td><span className={`font-bold ${acc == null ? '' : acc >= 75 ? 'text-[#5d6b16] dark:text-matcha' : acc < 50 ? 'text-orange-700' : ''}`}>{acc == null ? '—' : `${acc}%`}</span></td>
                    <td>{r.blind || '—'}</td><td>{r.week}</td></tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(WF_GROUPS) as WfGroup[]).map((g) => {
          const ids = WF_ITEMS.filter((w) => w.group === g).map((w) => w.id)
          const seen = ids.filter((id) => last.has(id))
          const right = seen.filter((id) => last.get(id)!.correct).length
          return (
            <Card key={g}>
              <div className="text-xs font-bold uppercase tracking-wider text-muted">Словотвір · тиждень {WF_GROUPS[g].week}</div>
              <div className="h-title text-lg">{WF_GROUPS[g].ua}</div>
              <div className="mt-2 text-sm"><b>{right}</b>/{ids.length} засвоєно · {seen.length} спробувала</div>
            </Card>
          )
        })}
      </div>

      <Card>
        <div className="h-title text-xl">Журнал «точок росту»</div>
        <p className="text-xs text-muted">Завдання, де остання відповідь неправильна або пропущена. Зникають, коли Саша відповідає правильно.</p>
        {gp.length === 0 ? <p className="mt-3 text-sm text-muted">Порожньо.</p> : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {gp.map((x) => {
              const w = wfById(x.item_id)
              const m = mcqById(x.item_id)
              return (
                <li key={x.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
                  <div className="min-w-0 flex-1">
                    {w && <><b>{w.base}</b> → {w.answers[0]} <span className="text-muted">· відповідь: {x.answer ? <s>{x.answer}</s> : 'порожньо'}</span></>}
                    {m && <><span>{m.passage?.title ? `${m.passage.title} · ` : ''}{m.passage?.parts ? 'Зайва частина' : m.stem.slice(0, 90)}{!m.passage?.parts && m.stem.length > 90 ? '…' : ''}</span> <span className="text-muted">· правильна {LETTERS[m.answer]}, відповідь: {x.skipped ? 'пропуск' : LETTERS[Number(x.answer)]}{x.eliminated != null && ` · викреслено ${x.eliminated}`}</span></>}
                  </div>
                  <Pill>{label(statKey(x.item_id)).replace('Англ. · ', '')} · {fmtUa(x.day)}</Pill>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
    </div>
  )
}
