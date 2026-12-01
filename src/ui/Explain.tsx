import { useEffect, type ReactNode } from 'react'
import { Marker, HandUnderline } from './Ink'

/* ─────────────────────────── Word diff ───────────────────────────
   Shows how a base word turns into the answer: letters that disappear (red, struck)
   and letters that are added (orange, bold). Recursive longest-common-substring
   alignment (like Python’s difflib), so “explain → explanation” reads expla[i]n → expla n [ation]. */

export type Seg = { t: string; k: 'keep' | 'del' | 'add' }

function lcsub(a: string, b: string): [number, number, number] {
  let best: [number, number, number] = [0, 0, 0]
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    let n = 0
    while (i + n < a.length && j + n < b.length && a[i + n] === b[j + n]) n++
    // longer match wins; on a tie, the one earlier in the new word (keeps stems aligned)
    if (n > best[2] || (n === best[2] && n > 0 && j < best[1])) best = [i, j, n]
  }
  return best
}

export function diffWord(base: string, target: string): { from: Seg[]; to: Seg[] } {
  const a = base.toLowerCase(), b = target.toLowerCase()
  const from: Seg[] = [], to: Seg[] = []
  const push = (arr: Seg[], t: string, k: Seg['k']) => {
    if (!t) return
    const last = arr[arr.length - 1]
    if (last && last.k === k) last.t += t; else arr.push({ t, k })
  }
  const rec = (x: string, y: string) => {
    const [i, j, n] = lcsub(x, y)
    // a lone matching letter in the middle of the new part is a coincidence (argue → argu[m]e[nt])
    if (n === 0 || (n === 1 && j > 0)) { push(from, x, 'del'); push(to, y, 'add'); return }
    rec(x.slice(0, i), y.slice(0, j))
    push(from, x.slice(i, i + n), 'keep'); push(to, y.slice(j, j + n), 'keep')
    rec(x.slice(i + n), y.slice(j + n))
  }
  rec(a, b)
  return { from, to }
}

export function WordDiff({ base, target, size = 'lg' }: { base: string; target: string; size?: 'lg' | 'md' }) {
  const { from, to } = diffWord(base, target)
  const dels = from.filter((s) => s.k === 'del').map((s) => s.t)
  const adds = to.filter((s) => s.k === 'add').map((s) => s.t)
  const big = size === 'lg' ? 'text-3xl md:text-4xl' : 'text-2xl'
  return (
    <div className="flex flex-col items-center gap-3">
      <div className={`flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 font-black tracking-tight ${big}`}>
        <span>{from.map((s, k) => s.k === 'del'
          ? <span key={k} className="text-orange-700 line-through decoration-[3px] dark:text-[#ff7a4a]">{s.t}</span>
          : <span key={k}>{s.t}</span>)}</span>
        <span className="text-orange">→</span>
        <span>{to.map((s, k) => s.k === 'add'
          ? <span key={k} className="rounded-md bg-orange px-0.5 text-ink">{s.t}</span>
          : <span key={k}>{s.t}</span>)}</span>
      </div>
      {(dels.length > 0 || adds.length > 0) && (
        <div className="flex flex-wrap justify-center gap-2 text-sm font-bold">
          {adds.map((a, k) => <span key={`a${k}`} className="rounded-full bg-orange px-3 py-1 text-ink">+ {a}</span>)}
          {dels.map((d, k) => <span key={`d${k}`} className="rounded-full border-2 border-orange-700 px-3 py-0.5 text-orange-700 dark:border-[#ff7a4a] dark:text-[#ff7a4a]">− {d} <span className="font-semibold" lang="uk">зникає</span></span>)}
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────── Explanation formatter ───────────────────────────
   Makes the key parts jump out of plain explanation text:
   affixes (-tion, un-) → orange chips · English words/phrases → bold accent ·
   «quotes» → highlighted · “→” → orange arrow · ✗/✓ examples on their own lines.
   The first sentence (usually the rule) is shown larger. */

// no look-behind (unsupported on iOS < 16.4)
const TOKEN = /==[^=]+?==|~~[^~]+?~~|«[^»]+»|→|(^|[\s(«“/])(-[a-zA-Z]+(?:\/-[a-zA-Z]+)*)|([a-zA-Z]+-)(?=[\s,.)»/]|$)|[A-Za-z][A-Za-z'’.…]*(?:[ -](?:[A-Za-z][A-Za-z'’.…]*|\+))*/g

function fmt(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(TOKEN)) {
    let t = m[0]
    let i = m.index ?? 0
    if (m[2]) { // suffix chip with its leading separator
      const lead = m[1] ?? ''
      if (i > last || lead) out.push(text.slice(last, i) + lead)
      i += lead.length; t = m[2]
      out.push(<span key={i} className="mx-0.5 inline-block rounded-md bg-orange px-1.5 font-black text-ink">{t}</span>)
      last = i + t.length
      continue
    }
    if (i > last) out.push(text.slice(last, i))
    if (t === '→') out.push(<span key={i} className="mx-0.5 font-black text-orange">→</span>)
    else if (t.startsWith('==')) out.push(<Marker key={i}>{t.slice(2, -2)}</Marker>)
    else if (t.startsWith('~~')) out.push(<HandUnderline key={i}>{t.slice(2, -2)}</HandUnderline>)
    else if (t.startsWith('«')) out.push(<Marker key={i}>{t.slice(1, -1)}</Marker>)
    else if (m[3]) out.push(<span key={i} className="mx-0.5 inline-block rounded-md bg-orange px-1.5 font-black text-ink">{t}</span>)
    else out.push(<b key={i} className="font-extrabold text-accent">{t}</b>)
    last = i + t.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Explain({ text, lead = true }: { text: string; lead?: boolean }) {
  // split into sentences, keeping abbreviations like “sth.” inside
  const parts = text.replace(/([.!?])\s+(?=[А-ЯІЇЄҐA-Z«✗✓(])/gu, '$1\u0000').split('\u0000').filter(Boolean)
  return (
    <div lang="uk" className="flex flex-col gap-2">
      {parts.map((p, k) => (
        <p key={k} className={k === 0 && lead ? 'text-lg font-bold leading-snug md:text-xl' : p.startsWith('✗') || p.startsWith('✓') ? 'rounded-xl border border-line px-3 py-1.5 font-semibold' : 'text-base font-semibold leading-relaxed opacity-90'}>
          {fmt(p)}
        </p>
      ))}
    </div>
  )
}

/* ─────────────────────────── Feedback modal ───────────────────────────
   Blurs the screen and shows a compact card with the result and the explanation.
   Enter / “Next” goes on; Esc / ✕ closes it (to look at the question again). */

export function FeedbackModal({ tone, title, children, onNext, onClose, nextLabel = 'Next →' }: {
  tone: 'ok' | 'no' | 'skip'; title: ReactNode; children: ReactNode; onNext: () => void; onClose: () => void; nextLabel?: string
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  const head = tone === 'ok' ? 'bg-matcha text-ink' : tone === 'no' ? 'bg-orange text-ink' : 'bg-fg text-bg'
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/30 p-3 backdrop-blur-md md:items-center" onClick={onClose}>
      <div className="pop w-full max-w-xl overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className={`flex items-center justify-between gap-3 px-5 py-3 ${head}`}>
          <div className="h-title text-xl">{title}</div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>
        <div className="max-h-[65dvh] overflow-y-auto px-5 py-5">{children}</div>
        <div className="safe-bottom flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <span className="hidden text-xs text-muted md:inline">Enter — next · Esc — close</span>
          <button className="btn btn-dark ml-auto !px-8" onClick={onNext} autoFocus>{nextLabel}</button>
        </div>
      </div>
    </div>
  )
}

/** Compact one-line version of the word scheme, for lists and theory cards. */
export function InlineDiff({ base, target }: { base: string; target: string }) {
  const { from, to } = diffWord(base, target)
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 font-bold">
      <span>{from.map((s, k) => s.k === 'del' ? <span key={k} className="text-orange-700 line-through decoration-2 dark:text-[#ff7a4a]">{s.t}</span> : <span key={k}>{s.t}</span>)}</span>
      <span className="text-orange">→</span>
      <span>{to.map((s, k) => s.k === 'add' ? <span key={k} className="rounded bg-orange px-0.5 text-ink">{s.t}</span> : <span key={k}>{s.t}</span>)}</span>
    </span>
  )
}
