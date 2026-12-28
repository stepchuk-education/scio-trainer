import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useSingleOpen } from './singleOpen'
import type { WeekScore } from '../lib/weekScore'
import { STATUS_LABEL, type Status } from '../lib/status'

/* The main number of the week: 0–100 with the plan marker; a tap shows what it is made of. */
export default function WeekScoreView({ s, tone = 'dark', teacher = false, big = true, status, missed = [] }: { s: WeekScore; tone?: 'dark' | 'light'; teacher?: boolean; big?: boolean; /** the one status (lib/status), the same for the student and the teacher */ status: Status; /** unfinished items of past weeks: the status pill opens them */ missed?: Array<{ key: string; week: number; en: string; done: number; target: number; to: string }> }) {
  const [open, setOpen, box] = useSingleOpen<false | 'parts' | 'missed'>(false)
  const onTrack = status.key === 'ok'
  const track = tone === 'dark' ? 'bg-bg/15' : 'bg-grey-200 dark:bg-ink-800'
  const marker = tone === 'dark' ? 'bg-bg' : 'bg-fg'
  return (
    <div ref={box}>
      {/* only “з чого складається” opens the parts; the status pill about past weeks opens what is unfinished */}
      <div className="block w-full text-left">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`h-display tabular-nums ${big ? 'text-5xl' : 'text-3xl'}`}>{s.total}</span>
          <span className="text-sm font-bold opacity-70" lang="uk">/100 · бали тижня</span>
          {missed.length > 0 && /незаверш/.test(status.ua)
            ? <button onClick={() => setOpen(open === 'missed' ? false : 'missed')} aria-expanded={open === 'missed'} className={`ml-auto ${STATUS_LABEL[status.key]} hover:brightness-95`} lang="uk">⚠ {status.ua}{status.reason ? ` · ${status.reason}` : ''} {open === 'missed' ? '▴' : '▾'}</button>
            : <span className={`ml-auto ${STATUS_LABEL[status.key]}`} lang="uk">{status.key === 'help' || status.key === 'slight' ? '⚠ ' : ''}{status.ua}{status.reason ? ` · ${status.reason}` : ''}</span>}
        </div>
        {/* many mistakes this week: a calm note, not orange — the place to work on them is «Підтягнути» */}
        {status.note && (teacher
          ? <a href="#pullup" className="mt-2 inline-block rounded-full border border-current/30 px-3 py-0.5 text-xs font-bold opacity-90 hover:border-current/60" lang="uk">↻ {status.note}</a>
          : <Link to="/pull-up" className="mt-2 inline-block rounded-full border border-current/30 px-3 py-0.5 text-xs font-bold opacity-90 hover:border-current/60" lang="uk">↻ {status.note} →</Link>)}
        <div className={`relative mt-3 h-3 rounded-full ${track}`}>
          <div className={`h-full rounded-full ${onTrack ? 'bg-matcha' : status.key === 'help' || status.key === 'slight' ? 'bg-orange' : 'bg-grey-300'}`} style={{ width: `${Math.max(s.total ? 3 : 0, s.total)}%` }} />
          {s.expected > 0 && s.expected < 100 && <div className={`absolute -top-1 h-5 w-1 rounded ${marker}`} style={{ left: `calc(${s.expected}% - 2px)` }} />}
        </div>
        <div className="mt-1 flex justify-between text-[11px] font-semibold opacity-70" lang="uk">
          <span>▮ на сьогодні за планом ≈ {s.expected}</span>
          <button onClick={() => setOpen(open === 'parts' ? false : 'parts')} aria-expanded={open === 'parts'} className="underline">{open === 'parts' ? 'сховати' : 'з чого складається'}</button>
        </div>
      </div>
      {open === 'missed' && (
        <ul className="pop mt-3 flex flex-col gap-1.5 text-xs" lang="uk">
          <li className="font-bold opacity-70">Незавершене з минулих тижнів — надолуж, коли буде час:</li>
          {missed.map((i) => (
            <li key={i.key}>
              <Link to={i.to} className="flex items-center justify-between gap-2 rounded-xl border border-current/20 px-3 py-2 hover:border-current/50">
                <span className="font-bold">W{i.week} · {i.en}</span>
                <span className="shrink-0 tabular-nums opacity-70">{i.done}/{i.target} →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {open === 'parts' && (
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
