import { useState } from 'react'
import { useSingleOpen } from './singleOpen'
import type { WeekScore } from '../lib/weekScore'

/* The main number of the week: 0–100 with the plan marker; a tap shows what it is made of. */
export default function WeekScoreView({ s, tone = 'dark', teacher = false, big = true, missed = 0 }: { s: WeekScore; tone?: 'dark' | 'light'; teacher?: boolean; big?: boolean; /** unfinished tasks of past weeks */ missed?: number }) {
  const [open, setOpen, box] = useSingleOpen(false)
  void teacher // the same words for the student and the teacher (Ukrainian)
  // compared with the plan at the end of yesterday (a morning before practice is not “behind”)
  const behind = Math.max(0, s.expectedYesterday - s.total)
  // “on track” only when the past weeks are closed too: 3+ unfinished tasks of past weeks — a clear orange signal
  const tails = missed >= 3
  const onTrack = behind < 15 && !tails
  const track = tone === 'dark' ? 'bg-bg/15' : 'bg-grey-200 dark:bg-ink-800'
  const marker = tone === 'dark' ? 'bg-bg' : 'bg-fg'
  return (
    <div ref={box}>
      <button onClick={() => setOpen(!open)} className="block w-full text-left" aria-expanded={open}>
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`h-display tabular-nums ${big ? 'text-5xl' : 'text-3xl'}`}>{s.total}</span>
          <span className="text-sm font-bold opacity-70" lang="uk">/100 · бали тижня</span>
          {tails
            ? <span className="ml-auto rounded-full bg-orange px-2.5 py-0.5 text-xs font-black text-ink" lang="uk">⚠ {missed} незавершених з минулих тижнів</span>
            : onTrack
            ? <span className="ml-auto rounded-full bg-matcha px-2.5 py-0.5 text-xs font-black text-ink">за планом ✓</span>
            : behind <= 30
              ? <span className="ml-auto text-xs font-bold opacity-60">трохи позаду</span>
              : <span className="ml-auto rounded-full bg-orange px-2.5 py-0.5 text-xs font-black text-ink">сильно позаду — варто надолужити</span>}
        </div>
        <div className={`relative mt-3 h-3 rounded-full ${track}`}>
          <div className={`h-full rounded-full ${onTrack ? 'bg-matcha' : behind <= 30 ? 'bg-grey-300' : 'bg-orange'}`} style={{ width: `${Math.max(s.total ? 3 : 0, s.total)}%` }} />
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
