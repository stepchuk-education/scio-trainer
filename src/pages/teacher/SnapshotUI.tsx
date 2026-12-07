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
        <div className="text-sm font-black tabular-nums">{pct}%</div>
      </div>
      <div className="relative mt-2 h-3 rounded-full bg-grey-200 dark:bg-ink-800">
        <div className={`h-full rounded-full ${r.ratio >= r.expected - 0.1 ? 'bg-matcha' : 'bg-orange'}`} style={{ width: `${r.ratio > 0 ? Math.max(4, pct) : 0}%` }} />
        {r.expected < 1 && <div className="absolute -top-1 h-5 w-1 rounded bg-fg" style={{ left: `calc(${exp}% - 2px)` }} title="має бути на сьогодні" />}
      </div>
      <div className="mt-1 text-[11px] font-semibold opacity-60">зроблено {r.done}/{r.target} · ▮ має бути на сьогодні ≈ {exp}%</div>
      {chips && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.items.map((i) => {
            const full = i.done >= i.target
            return <span key={i.key} className={`rounded-full px-2.5 py-1 text-xs font-bold ${full ? 'bg-matcha text-ink' : i.done > 0 ? 'border border-orange' : 'border border-line'}`}>{full ? '✓ ' : ''}{i.en} <span className="tabular-nums opacity-70">{i.done}/{i.target}</span></span>
          })}
        </div>
      )}
      {chips && s.missed.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-accent">Не завершено з минулих тижнів</div>
          <div className="flex flex-wrap gap-1.5">{s.missed.map((i) => <span key={i.key} className="rounded-full bg-orange px-2.5 py-1 text-xs font-bold text-ink">{i.en} <span className="tabular-nums opacity-70">{i.done}/{i.target} · W{i.week}</span></span>)}</div>
        </div>
      )}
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
