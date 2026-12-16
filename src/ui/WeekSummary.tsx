import type { weekSummary } from '../lib/summary'

/** Two columns: going well / worth more attention, each item with its own mark. */
export default function WeekSummary({ s, title = 'Your week in short', stack = false }: { s: ReturnType<typeof weekSummary>; title?: string; stack?: boolean }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-5" lang="uk">
      <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">{title}</div>
      <div className={`mt-3 grid gap-4 ${stack ? '' : 'md:grid-cols-2'}`}>
        <div>
          <div className="mb-1 text-xs font-black uppercase tracking-wider text-[#5d6b16] dark:text-matcha">Going well</div>
          {s.good.length ? <ul className="flex flex-col gap-1.5 text-sm">{s.good.map((l) => <li key={l.area + l.text} className="flex gap-2"><span className="shrink-0 font-black text-[#5d6b16] dark:text-matcha">✓</span><span><b>{l.area}:</b> {l.text}{l.sub && <span className="block text-xs font-semibold text-muted">{l.sub}</span>}</span></li>)}</ul> : <p className="text-sm text-muted">{s.emptyGood}</p>}
        </div>
        <div>
          <div className="mb-1 text-xs font-black uppercase tracking-wider text-accent">Worth more attention</div>
          {s.work.length ? <ul className="flex flex-col gap-1.5 text-sm">{s.work.map((l) => <li key={l.area + l.text} className="flex gap-2"><span className="mt-[0.45em] h-2 w-2 shrink-0 rounded-full bg-orange" /><span><b>{l.area}:</b> {l.text}{l.sub && <span className="block text-xs font-semibold text-muted">{l.sub}</span>}</span></li>)}</ul> : <p className="text-sm text-muted">{s.emptyWork}</p>}
        </div>
      </div>
    </div>
  )
}
