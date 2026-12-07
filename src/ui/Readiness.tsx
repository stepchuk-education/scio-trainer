import { useState } from 'react'
import { fmtUa } from '../lib/dates'
import type { preparation, mockAverages } from '../lib/readiness'

type Who = 'student' | 'teacher'
const pc = (x: number) => `${Math.round(x * 100)}%`
const barCls = (x: number) => (x >= 0.75 ? 'bg-matcha' : x >= 0.4 ? 'bg-orange/60' : 'bg-orange')

/** “Preparation”: one percentage from five weighted parts; a click shows the parts. */
export function PrepCard({ p, who, open: open0 = false }: { p: ReturnType<typeof preparation>; who: Who; open?: boolean }) {
  const [open, setOpen] = useState(open0)
  const T = (en: string, ua: string) => (who === 'student' ? en : ua)
  return (
    <div className="rounded-3xl border border-line bg-card p-5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-end justify-between gap-3 text-left" aria-expanded={open}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{T('Preparation', 'Підготовка')}</div>
          <div className="mt-1 flex items-baseline gap-2"><span className="h-display text-4xl tabular-nums">{pc(p.total)}</span><span className="text-sm font-semibold text-muted" lang="uk">{who === 'student' ? 'з усього, що дає бали на тесті' : 'зважено: програма, слова, стратегія, пробні, помилки'}</span></div>
        </div>
        <span className="text-xs font-bold text-muted">{open ? T('hide ↑', 'сховати ↑') : T('what’s inside ↓', 'з чого складається ↓')}</span>
      </button>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className={`h-full rounded-full ${barCls(p.total)}`} style={{ width: `${Math.max(p.total > 0 ? 3 : 0, p.total * 100)}%` }} /></div>
      {open && (
        <ul className="mt-4 flex flex-col gap-2.5 text-sm">
          {p.parts.map((x) => (
            <li key={x.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
              <span className="font-bold">{T(x.en, x.ua)} <span className="text-xs font-semibold text-muted">· {x.weight}%</span></span>
              <span className="text-xs font-semibold tabular-nums"><b className="text-sm">{pc(Math.min(1, x.ratio))}</b> · {x.detail}</span>
              <span className="col-span-2 h-2 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><span className={`block h-full rounded-full ${barCls(x.ratio)}`} style={{ width: `${Math.min(100, x.ratio * 100)}%` }} /></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Average mock score per exam (as % of the maximum), and every test underneath. */
export function MockScores({ m, who }: { m: ReturnType<typeof mockAverages>; who: Who }) {
  const [open, setOpen] = useState(false)
  const T = (en: string, ua: string) => (who === 'student' ? en : ua)
  const Tile = ({ label, a }: { label: string; a: { pct: number; n: number } | null }) => (
    <div className="rounded-2xl bg-fg p-4 text-bg">
      <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">{label}</div>
      <div className="h-display mt-1 text-3xl tabular-nums">{a ? pc(a.pct) : '—'}</div>
      <div className="text-xs font-semibold opacity-70">{a ? T(`average of ${a.n} ${a.n === 1 ? 'test' : 'tests'}`, `середнє з ${a.n} ${a.n === 1 ? 'тесту' : 'тестів'}`) : T('no tests yet', 'тестів ще немає')}</div>
    </div>
  )
  return (
    <div className="rounded-3xl border border-line bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted">{T('Mock tests · average score', 'Пробні тести · середній бал')}</div>
        {m.rows.length > 0 && <button onClick={() => setOpen(!open)} className="text-xs font-bold underline">{open ? T('hide', 'сховати') : T(`all tests · ${m.rows.length}`, `усі тести · ${m.rows.length}`)}</button>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3"><Tile label="English" a={m.en} /><Tile label="GAP" a={m.gap} /></div>
      <p className="mt-2 text-[11px] text-muted" lang="uk">% від максимуму, щоб порівнювати тести з аудіюванням і без нього.</p>
      {open && (
        <ul className="mt-3 divide-y divide-line text-sm">
          {m.rows.map((x) => (
            <li key={x.r.id} className="py-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{x.label} <span className="text-xs font-semibold text-muted">· {fmtUa(x.r.date)}</span></span>
                <span className="font-black tabular-nums">{(Math.round(x.r.score * 10) / 10).toString().replace('.', ',')}<span className="text-xs font-semibold text-muted">/{x.max}</span> · {pc(x.pct)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className={`h-full rounded-full ${barCls(x.pct)}`} style={{ width: `${Math.min(100, x.pct * 100)}%` }} /></div>
              <div className="mt-1 text-xs text-muted">✓ {x.r.correct} · ✗ {x.r.wrong} · {T('skipped', 'пропуск')} {x.r.skipped}{x.r.note.includes('помилки:') ? ` · ${x.r.note.split(' · ').filter((s) => s.startsWith('помилки') || s.startsWith('чому')).join(' · ')}` : ''}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** “Readiness ≈ 34%” with an explanation on hover (or tap on a phone) instead of a big card. */
export function ReadinessTip({ p }: { p: ReturnType<typeof preparation> }) {
  const [open, setOpen] = useState(false)
  return (
    <span className="group relative inline-flex">
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(!open) }} className="flex items-center gap-1.5 rounded-full border border-current/30 px-2.5 py-0.5 text-xs font-bold opacity-80 hover:opacity-100" aria-expanded={open}>
        Readiness ≈ {pc(p.total)} <span className="grid h-4 w-4 place-items-center rounded-full border border-current text-[9px]">i</span>
      </button>
      <span onClick={(e) => e.stopPropagation()} className={`absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl bg-bg p-4 text-left text-xs font-semibold text-fg shadow-2xl ring-1 ring-line ${open ? 'block' : 'hidden group-hover:block'}`} lang="uk">
        <span className="block text-sm font-black">Твоя орієнтовна готовність до тесту</span>
        <span className="mt-1 block text-muted">Росте з усім, що ти робиш на платформі:</span>
        {p.parts.map((x) => (
          <span key={x.key} className="mt-1.5 block">
            <span className="flex justify-between gap-2"><span>{x.ua} <span className="text-muted">· {x.weight}%</span></span><b className="tabular-nums">{pc(Math.min(1, x.ratio))}</b></span>
            <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><span className={`block h-full rounded-full ${barCls(x.ratio)}`} style={{ width: `${Math.min(100, x.ratio * 100)}%` }} /></span>
          </span>
        ))}
      </span>
    </span>
  )
}
