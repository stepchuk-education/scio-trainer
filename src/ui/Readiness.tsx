import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useSingleOpen } from './singleOpen'
import { fmtUa } from '../lib/dates'
import type { preparation, mockAverages } from '../lib/readiness'

type Who = 'student' | 'teacher'
const pc = (x: number) => `${Math.round(x * 100)}%`
const pts = (x: number) => (Math.round(x * 10) / 10).toString().replace('.', ',')
const barCls = (x: number) => (x >= 0.75 ? 'bg-matcha' : x >= 0.4 ? 'bg-orange/60' : 'bg-orange')

/** “Preparation”: one percentage from five weighted parts; a click shows the parts. */
export function PrepCard({ p, who, open: open0 = false }: { p: ReturnType<typeof preparation>; who: Who; open?: boolean }) {
  const [open, setOpen, box] = useSingleOpen(false, open0)
  const T = (en: string, ua: string) => (who === 'student' ? en : ua)
  return (
    <div ref={box} className="rounded-3xl border border-line bg-card p-5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-end justify-between gap-3 text-left" aria-expanded={open}>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Готовність до тесту</div>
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
  const [open, setOpen, box] = useSingleOpen(false)
  const T = (_en: string, ua: string) => { void who; return ua }
  // the main number is the SCIO score (points of the maximum), as on the real result; % of the maximum is smaller, with a note
  const Tile = ({ label, a }: { label: string; a: { pct: number; n: number; pts: number | null; max: number | null } | null }) => (
    <div className="rounded-2xl bg-fg p-4 text-bg">
      <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">{label}</div>
      <div className="mt-1 flex items-baseline gap-2">
        {a && a.pts != null ? <><span className="h-display text-3xl tabular-nums">{pts(a.pts)}<span className="text-base opacity-60">/{a.max}</span></span><span className="text-sm font-bold tabular-nums opacity-60">· {pc(a.pct)}*</span></>
          : <span className="h-display text-3xl tabular-nums">{a ? `${pc(a.pct)}*` : '—'}</span>}
      </div>
      <div className="text-xs font-semibold opacity-70">{a ? T(`average of ${a.n} ${a.n === 1 ? 'test' : 'tests'}`, `середнє з ${a.n} ${a.n === 1 ? 'тесту' : 'тестів'}`) : T('no tests yet', 'тестів ще немає')}</div>
    </div>
  )
  return (
    <div ref={box} className="rounded-3xl border border-line bg-card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Mock tests · середній бал</div>
        {m.rows.length > 0 && <button onClick={() => setOpen(!open)} className="text-xs font-bold underline">{open ? T('hide', 'сховати') : T(`all tests · ${m.rows.length}`, `усі тести · ${m.rows.length}`)}</button>}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3"><Tile label="English" a={m.en} /><Tile label="GAP" a={m.gap} /></div>
      <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted" lang="uk"><span>Бал — як у SCIO: +1 за правильну, −⅓ за неправильну, 0 за пропуск. * % — частка від максимуму балів, не перцентиль.</span><ScoreInfo /></p>
      {open && (
        <ul className="mt-3 divide-y divide-line text-sm">
          {m.rows.map((x) => (
            <li key={x.r.id} className="py-2">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-bold">{x.label} <span className="text-xs font-semibold text-muted">· {fmtUa(x.r.date)}</span></span>
                <span className="font-black tabular-nums">{pts(x.r.score)}<span className="text-xs font-semibold text-muted">/{x.max} · {pc(x.pct)}*</span></span>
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

/** ⓘ under the mock scores: the SCIO score, our % of the maximum, and the percentile of the real test. */
function ScoreInfo() {
  const [open, setOpen, box] = useSingleOpen(false)
  return (
    <span ref={box} className="relative inline-flex shrink-0">
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(!open) }} aria-expanded={open} aria-label="How is the score counted?"
        className="grid h-5 w-5 place-items-center rounded-full border border-current text-[10px] font-black opacity-70 hover:opacity-100">i</button>
      {open && createPortal(
        <>
        <span onClick={(e) => { e.stopPropagation(); setOpen(false) }} className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" />
        <span onClick={(e) => e.stopPropagation()} className="fixed left-1/2 top-1/2 z-[101] w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-bg p-5 text-left text-xs font-semibold leading-relaxed text-fg shadow-2xl ring-1 ring-line" lang="uk">
          <span className="flex items-start justify-between gap-2"><span className="block text-sm font-black">Як рахується результат</span><button onClick={() => setOpen(false)} className="text-muted" aria-label="Close">✕</button></span>
          <span className="mt-2 block"><b>Бал</b> — як у справжньому тесті SCIO: +1 за правильну відповідь, −⅓ за неправильну, 0 за пропуск (в English 53–60 без штрафу). Максимум — кількість завдань (English 60, GAP 54).</span>
          <span className="mt-2 block"><b>%</b> — наш допоміжний показник: бал як частка від максимуму. Він потрібен, щоб порівнювати тести різної довжини. SCIO такого числа не видає.</span>
          <span className="mt-2 block"><b>Перцентиль</b> — головна цифра справжнього результату: скільки відсотків учасників того самого терміну отримали менший бал. Саме на нього зазвичай дивляться університети. Він залежить від результатів інших учасників, тому на пробному тесті його порахувати не можна. Перцентиль ≠ %: 50% балів — це не «краще за 50% учасників».</span>
        </span>
        </>, document.body,
      )}
    </span>
  )
}

/** ⓘ next to the readiness %: a click opens what it is made of. */
export function ReadinessInfo({ p, light = false }: { p: ReturnType<typeof preparation>; light?: boolean }) {
  const [open, setOpen, box] = useSingleOpen(false)
  return (
    <span ref={box} className="relative inline-flex">
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(!open) }} aria-expanded={open} aria-label="What is readiness?"
        className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] font-black ${light ? 'border-current' : 'border-current opacity-70 hover:opacity-100'}`}>i</button>
      {open && createPortal(
        <>
        {/* a solid card over everything (rendered at the page root, so nothing below shows through), on a dim backdrop */}
        <span onClick={(e) => { e.stopPropagation(); setOpen(false) }} className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" />
        <span onClick={(e) => e.stopPropagation()} className="fixed left-1/2 top-1/2 z-[101] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-bg p-5 text-left text-xs font-semibold text-fg shadow-2xl ring-1 ring-line" lang="uk">
          <span className="flex items-start justify-between gap-2"><span className="block text-sm font-black">Готовність до тесту</span><button onClick={() => setOpen(false)} className="text-muted" aria-label="Close">✕</button></span>
          <span className="mt-1 block text-muted">Орієнтовна оцінка. Росте з усім, що робиться на платформі:</span>
          {p.parts.map((x) => (
            <span key={x.key} className="mt-1.5 block">
              <span className="flex justify-between gap-2"><span>{x.ua} <span className="text-muted">· {x.weight}%</span></span><b className="tabular-nums">{pc(Math.min(1, x.ratio))}</b></span>
              <span className="mt-0.5 block h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><span className={`block h-full rounded-full ${barCls(x.ratio)}`} style={{ width: `${Math.min(100, x.ratio * 100)}%` }} /></span>
              <span className="block text-[10px] text-muted">{x.detail}</span>
            </span>
          ))}
        </span>
        </>, document.body,
      )}
    </span>
  )
}
