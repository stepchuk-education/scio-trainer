import { useState } from 'react'
import { ReadinessInfo } from '../../ui/Readiness'
import type { preparation } from '../../lib/readiness'
import { fmtUa } from '../../lib/dates'
import { weekTitle } from '../../lib/program'
import type { Flag, FlagGo, Snapshot } from './snapshot'
import type { TestResult } from '../../lib/types'

const FLAG_CLS: Record<Flag['tone'], string> = {
  alert: 'bg-orange text-ink',
  warn: 'border border-orange',
  ok: 'bg-matcha text-ink',
}

export function Flags({ flags, max, onGo }: { flags: Flag[]; max?: number; onGo?: (g: FlagGo) => void }) {
  const list = max ? flags.slice(0, max) : flags
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((f) => onGo && f.go
        ? <button key={f.text} onClick={() => onGo(f.go!)} className={`rounded-full px-2.5 py-1 text-left text-xs font-bold transition hover:-translate-y-0.5 ${FLAG_CLS[f.tone]}`}>{f.text} →</button>
        : <span key={f.text} className={`rounded-full px-2.5 py-1 text-xs font-bold ${FLAG_CLS[f.tone]}`}>{f.text}</span>)}
      {max && flags.length > max && <span className="px-1 py-1 text-xs font-bold text-muted">+{flags.length - max}</span>}
    </div>
  )
}

/** This week of the program: how much of the plan is done. */
export function WeekProgress({ s, chips = false }: { s: Snapshot; chips?: boolean }) {
  const r = s.nowRow
  if (!s.week || !r) return <div className="text-sm text-muted">Програма ще не почалась або вже завершена.</div>
  const pct = Math.round(r.ratio * 100)
  const exp = Math.round(r.expected * 100)
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-sm font-bold">{weekTitle(s.week, 'en')} · <span className="font-semibold opacity-60">{fmtUa(s.week.start)}–{fmtUa(s.week.end)}</span></div>
        <div className="shrink-0 text-right text-sm font-black tabular-nums">{r.done}/{r.target} <span className="block text-[10px] font-bold uppercase tracking-wider opacity-60">завдань тижня</span></div>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-grey-200 dark:bg-ink-800">
        <div className={`h-full rounded-full ${r.ratio >= r.expected - 0.1 ? 'bg-matcha' : 'bg-orange'}`} style={{ width: `${r.ratio > 0 ? Math.max(4, pct) : 0}%` }} />
        {r.expected < 1 && <div className="absolute -top-1 h-5 w-1 rounded bg-fg" style={{ left: `calc(${exp}% - 2px)` }} title="має бути на сьогодні" />}
      </div>
      <div className="mt-1 text-[11px] font-semibold opacity-60">▮ на сьогодні за планом ≈ {Math.round(r.expected * r.target)} завдань</div>
      {chips && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.items.map((i) => {
            const full = i.done >= i.target
            return <span key={i.key} className={`rounded-full px-2.5 py-1 text-xs font-bold ${full ? 'bg-matcha text-ink' : i.done > 0 ? 'border border-orange' : 'border border-line'}`}>{full ? '✓ ' : ''}{i.en} <span className="tabular-nums opacity-70">{i.done}/{i.target}</span></span>
          })}
        </div>
      )}
      {chips && <MissedList s={s} />}
    </div>
  )
}

/** Unfinished tasks of past weeks — each with what exactly is left (for words: the words themselves). */
export function MissedList({ s, dark }: { s: Snapshot; dark?: boolean }) {
  if (!s.missed.length) return null
  return (
    <div id="missed" className="scroll-mt-24 rounded-2xl">
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-accent">Не завершено з минулих тижнів · {s.missed.length}</div>
      <ul className={`divide-y rounded-2xl border ${dark ? 'divide-bg/15 border-bg/20' : 'divide-line border-line'}`}>
        {s.missed.map((i) => {
          const words = s.missedWords[i.key]
          return (
            <li key={i.key} className="px-3 py-2 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{i.en} <span className="font-semibold opacity-60">· W{i.week}</span></span>
                <span className="shrink-0 text-xs font-black tabular-nums">{i.done}/{i.target}</span>
              </div>
              <div className="text-xs opacity-70">
                {words?.length
                  ? <>{i.key.endsWith('-workout') ? 'ще не пройшла у воркауті' : 'ще не вивчила'} ({words.length}): <span className="font-semibold">{words.join(', ')}</span></>
                  : <>{i.ua}: залишилось {i.target - i.done}</>}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

const pts = (r: TestResult) => Math.round((r.correct - r.wrong / 3) * 10) / 10
export const examName = (e: TestResult['exam']) => (e === 'en' ? 'English' : 'GAP')

/** Mock tests and real attempts, newest first. */
export function MockList({ results, max }: { results: TestResult[]; max?: number }) {
  const list = max ? results.slice(0, max) : results
  if (!list.length) return <p className="text-sm text-muted">Поки немає результатів пробних тестів.</p>
  return (
    <ul className="divide-y divide-line text-sm">
      {list.map((r) => {
        const total = r.correct + r.wrong + r.skipped
        return (
          <li key={r.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <div className="font-bold">{examName(r.exam)} · <span className="font-semibold text-muted">{r.kind === 'mock' ? 'пробний' : r.note.startsWith('baseline') ? 'діагностика' : 'реальний'} · {fmtUa(r.date)}</span></div>
              <div className="text-xs text-muted">✓ {r.correct} · ✗ {r.wrong} · пропуск {r.skipped}{r.percentile != null ? ` · перцентиль ${r.percentile}` : ''}</div>
            </div>
            <div className="shrink-0 text-right"><span className="h-display text-2xl tabular-nums">{Number.isFinite(r.score) && r.score ? Math.round(r.score * 10) / 10 : pts(r)}</span><span className="text-xs font-bold text-muted">/{total}</span></div>
          </li>
        )
      })}
    </ul>
  )
}

/** The whole course for the teacher: % done overall, one segment per week (click to look inside), and the chosen week's topics. */
export function CoursePath({ s, prep }: { s: Snapshot; prep?: ReturnType<typeof preparation> }) {
  const rows = s.plan.rows
  const nowN = s.nowRow?.w.n ?? rows.find((r) => r.expected > 0 && r.expected < 1)?.w.n ?? rows[0]?.w.n
  const [sel, setSel] = useState<number>(nowN)
  const target = rows.reduce((m, r) => m + r.target, 0)
  const done = rows.reduce((m, r) => m + r.done, 0)
  const course = target ? done / target : 0
  const pct = (x: number) => (x * 100 < 10 && x > 0 ? (Math.round(x * 1000) / 10).toString().replace('.', ',') : String(Math.round(x * 100)))
  const r = rows.find((x) => x.w.n === sel) ?? rows[0]
  if (!r) return null
  const isNow = r.w.n === nowN
  const future = r.expected === 0
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-2">
          {prep ? <><span className="h-display text-2xl tabular-nums">{Math.round(prep.total * 100)}%</span><span className="text-sm font-bold opacity-70">готовність до тесту (весь курс)</span><ReadinessInfo p={prep} /><span className="text-sm font-semibold opacity-60">· програма: {done}/{target} завдань</span></>
            : <><span className="h-display text-4xl tabular-nums">{pct(course)}%</span><span className="text-sm font-bold opacity-70">курсу пройдено · {done}/{target} завдань</span></>}
        </div>
        <span className="text-xs font-semibold opacity-60">натисніть на тиждень, щоб подивитись</span>
      </div>
      <div className="mt-3 flex gap-1.5">
        {rows.map((x) => {
          const on = x.w.n === sel, now = x.w.n === nowN
          return (
            <button key={x.w.n} onClick={() => setSel(x.w.n)} className="min-w-0 flex-1 text-center" aria-pressed={on}>
              <div className={`relative h-4 overflow-hidden rounded-full bg-bg/15 ${on ? 'ring-2 ring-orange ring-offset-2 ring-offset-fg' : ''}`}>
                <div className={`h-full rounded-full ${x.expected === 1 && x.ratio < 0.6 ? 'bg-orange' : 'bg-matcha dark:bg-[#9aa53b]'}`} style={{ width: `${x.ratio > 0 ? Math.max(8, Math.round(x.ratio * 100)) : 0}%` }} />
              </div>
              <div className={`mt-1 text-[10px] font-bold ${now ? 'text-orange' : 'opacity-60'}`}>{now ? '● ' : ''}W{x.w.n}</div>
            </button>
          )
        })}
      </div>
      <div className="mt-4 border-t border-bg/15 pt-3">
        <div className="flex items-baseline justify-between gap-3">
          <div className="text-sm font-bold">{weekTitle(r.w, 'en')} · <span className="font-semibold opacity-60">{fmtUa(r.w.start)}–{fmtUa(r.w.end)}{isNow ? ' · зараз' : future ? ' · ще не почався' : ''}</span></div>
          <div className="text-sm font-black tabular-nums">{r.done}/{r.target}</div>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.items.map((i) => {
            const full = i.done >= i.target
            const missed = !full && r.expected === 1
            return <span key={i.key} className={`rounded-full px-2.5 py-1 text-xs font-bold ${full ? 'bg-matcha text-ink' : missed ? 'bg-orange text-ink' : i.done > 0 ? 'border border-orange' : 'border border-bg/25'}`}>{full ? '✓ ' : ''}{i.en} <span className="tabular-nums opacity-70">{i.done}/{i.target}</span></span>
          })}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-semibold opacity-60">
          <span>✓ матча — зроблено</span><span>помаранчевий — тиждень минув, не зроблено</span><span>рамка — почато / ще попереду</span>
        </div>
        {s.missed.length > 0 && <div className="mt-4"><MissedList s={s} dark /></div>}
      </div>
    </div>
  )
}
