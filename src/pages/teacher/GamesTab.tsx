import { Card } from '../../ui/kit'
import { GAME_NAME, fmtMin } from './Activity'
import type { StudentData } from './useStudentData'
import { weekSoFar } from '../../lib/program'
import { useToday } from '../../lib/hooks'
import { NORM } from '../../lib/norms'

/* Games: how often, how long, the favourite, where she does best and where weakest.
   “How well” = the score against the game's maximum, so different games compare. */

export default function GamesTab({ data }: { data: StudentData }) {
  const games = data.games
  const today = useToday()
  if (!games.length) return <Card><div className="h-title text-xl">Ігри</div><p className="mt-1 text-sm text-muted">Ще не грала.</p></Card>
  const by = new Map<string, typeof games>()
  for (const g of games) { const n = GAME_NAME[g.game] ?? g.game; by.set(n, [...(by.get(n) ?? []), g]) }
  const rows = [...by.entries()].map(([name, xs]) => {
    const rate = xs.filter((g) => g.total > 0).map((g) => Math.min(1, g.score / g.total))
    const avg = rate.length ? rate.reduce((a, b) => a + b, 0) / rate.length : null
    const recent = rate.slice(-3), early = rate.slice(0, 3)
    const trend = rate.length >= 5 ? recent.reduce((a, b) => a + b, 0) / recent.length - early.reduce((a, b) => a + b, 0) / early.length : null
    return { name, n: xs.length, min: xs.reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0), best: Math.max(...xs.map((g) => g.score)), avg, trend, last: xs.map((g) => g.day).sort().pop()! }
  }).sort((a, b) => b.n - a.n)
  const fav = rows[0]
  const rated = rows.filter((r) => r.avg != null && r.n >= 2)
  const bestG = [...rated].sort((a, b) => b.avg! - a.avg!)[0]
  const weakG = [...rated].sort((a, b) => a.avg! - b.avg!)[0]
  const total = rows.reduce((m, r) => m + r.min, 0)
  // the current programme week, per day: good when the daily average reaches the norm
  const wk = weekSoFar(today, data.settings.attempt2)
  const weekMin = games.filter((g) => g.day >= wk.start && g.day <= today).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0)
  const perDay = weekMin / wk.dayN
  const ok = perDay >= NORM.gamesDaily
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile v={fmtMin(total)} l={`усього · ${games.length} ігор`} />
        <Tile v={`${fmtMin(perDay)} / день`} l={`цей тиждень · ${wk.dayN}-й день з 7 · усього ${fmtMin(weekMin)} · рекомендовано ≥ ${NORM.gamesDaily} хв щодня`} tone={ok ? 'good' : 'bad'} />
        <Tile v={fav.name} l={`улюблена · ${fav.n} разів`} />
        <Tile v={bestG ? bestG.name : '—'} l={bestG ? `найкраще · ${Math.round(bestG.avg! * 100)}%` : 'мало даних'} />
      </div>
      {weakG && weakG !== bestG && <p className="text-sm"><b>Найслабше:</b> {weakG.name} — у середньому {Math.round(weakG.avg! * 100)}% від максимуму. Варто подивитися, які слова там «тікають».</p>}
      <Card>
        <ul className="divide-y divide-line text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2">
              <span className="font-bold">{r.name}</span>
              <span className="text-xs text-muted">{r.n}× · {fmtMin(r.min)} · рекорд {r.best}{r.avg != null ? ` · в середньому ${Math.round(r.avg * 100)}%` : ''}{r.trend != null ? (r.trend > 0.05 ? ' · ↗ краще' : r.trend < -0.05 ? ' · ↘ гірше' : ' · → рівно') : ''} · востаннє {r.last.slice(8)}.{r.last.slice(5, 7)}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

const Tile = ({ v, l, tone }: { v: string; l: string; tone?: 'good' | 'bad' }) => (
  <Card className={`min-w-0 ${tone === 'good' ? 'ring-2 ring-matcha' : tone === 'bad' ? 'ring-2 ring-orange' : ''}`}><div className={`h-title truncate text-xl ${tone === 'good' ? 'text-[#6b7a2a] dark:text-matcha' : tone === 'bad' ? 'text-accent' : ''}`}>{tone === 'good' ? '✓ ' : tone === 'bad' ? '⚠ ' : ''}{v}</div><div className="text-[11px] font-bold uppercase tracking-wider text-muted">{l}</div></Card>
)
