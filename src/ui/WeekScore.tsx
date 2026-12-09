import { useState } from 'react'
import type { WeekScore } from '../lib/weekScore'

/* The main number of the week: 0–100 with the plan marker; a tap shows what it is made of. */
export default function WeekScoreView({ s, tone = 'dark', teacher = false, big = true }: { s: WeekScore; tone?: 'dark' | 'light'; teacher?: boolean; big?: boolean }) {
  const [open, setOpen] = useState(false)
  const L = (en: string, ua: string) => (teacher ? ua : en)
  const onTrack = s.total >= s.expected - 5
  const track = tone === 'dark' ? 'bg-bg/15' : 'bg-grey-200 dark:bg-ink-800'
  const marker = tone === 'dark' ? 'bg-bg' : 'bg-fg'
  return (
    <div>
      <button onClick={() => setOpen(!open)} className="block w-full text-left" aria-expanded={open}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`h-display tabular-nums ${big ? 'text-5xl' : 'text-3xl'}`}>{s.total}</span>
          <span className="text-sm font-bold opacity-70">/100 · {L('week score', 'бали тижня')}</span>
          <span className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-black ${onTrack ? 'bg-matcha text-ink' : 'bg-orange text-ink'}`}>
            {onTrack ? L('on track ✓', 'за планом ✓') : L('a bit behind', 'трохи відстає')}
          </span>
        </div>
        <div className={`relative mt-3 h-3 rounded-full ${track}`}>
          <div className={`h-full rounded-full ${onTrack ? 'bg-matcha' : 'bg-orange'}`} style={{ width: `${Math.max(s.total ? 3 : 0, s.total)}%` }} />
          {s.expected > 0 && s.expected < 100 && <div className={`absolute -top-1 h-5 w-1 rounded ${marker}`} style={{ left: `calc(${s.expected}% - 2px)` }} />}
        </div>
        <div className="mt-1 flex justify-between text-[11px] font-semibold opacity-70" lang="uk">
          <span>▮ на сьогодні за планом ≈ {s.expected}</span>
          <span className="underline">{open ? 'сховати' : 'з чого складається'}</span>
        </div>
      </button>
      {open && (
        <ul className="pop mt-3 flex flex-col gap-2 text-xs" lang="uk">
          {s.parts.map((p) => (
            <li key={p.key}>
              <div className="flex justify-between gap-2 font-bold"><span>{p.ua}</span><span className="tabular-nums">{p.points}/{p.max}</span></div>
              <div className={`mt-0.5 h-1.5 overflow-hidden rounded-full ${track}`}><div className="h-full rounded-full bg-orange" style={{ width: `${(p.points / p.max) * 100}%` }} /></div>
              <div className="mt-0.5 opacity-70">{p.detail}</div>
            </li>
          ))}
          <li className="opacity-70">До неділі можна набрати 100. Завдання важать за часом: аудіювання — як 25 речень словотвору. Час рахується лише активний.</li>
        </ul>
      )}
    </div>
  )
}
