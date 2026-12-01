import type { ReactNode } from 'react'

/* ─────────────────────────── Hand-made ink ───────────────────────────
   The ABROAD “hand” layer for explanations:
   ==word==   → lime (matcha) highlighter — WHERE to look
   ~~phrase~~ → hand-drawn orange underline — the CONCLUSION
   Both wrap across lines (box-decoration-break: clone). */

const UNDERLINE = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M3 8.5 C 30 4.5, 55 10, 85 6.5 S 140 3.5, 168 7 S 192 7.5, 197 5" fill="none" stroke="#FA841A" stroke-width="3.2" stroke-linecap="round"/></svg>',
)}")`

export function Marker({ children }: { children: ReactNode }) {
  return (
    <mark
      className="rounded-[0.35em_0.2em_0.45em_0.25em] px-[0.22em] py-[0.02em] font-bold text-ink [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
      style={{ background: 'linear-gradient(100deg, rgba(214,223,159,0.35) 0%, #D6DF9F 6%, #D6DF9F 92%, rgba(214,223,159,0.5) 100%)' }}
    >{children}</mark>
  )
}

export function HandUnderline({ children }: { children: ReactNode }) {
  return (
    <span
      className="pb-[0.18em] font-bold [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
      style={{ backgroundImage: UNDERLINE, backgroundRepeat: 'no-repeat', backgroundPosition: '0 100%', backgroundSize: '100% 0.42em' }}
    >{children}</span>
  )
}

const INK = /==([^=]+?)==|~~([^~]+?)~~/g

/** Plain text with ==highlight== and ~~hand underline~~. */
export function ink(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(INK)) {
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    out.push(m[1] != null ? <Marker key={i}>{m[1]}</Marker> : <HandUnderline key={i}>{m[2]}</HandUnderline>)
    last = i + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Marker-and-pen doodles for the sidebar: decoration only. */
export function SidebarDoodles() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 224 900" preserveAspectRatio="xMidYMid slice" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* orange marker zigzag near the logo */}
      <path d="M148 70 l10 -12 l8 14 l10 -13 l8 13 l10 -12" stroke="#FA841A" strokeWidth="5" />
      {/* pen spiral, testing a new pen */}
      <path d="M176 540 c -14 -6 -30 6 -22 20 c 8 14 34 10 36 -8 c 2 -20 -26 -32 -44 -18 c -20 16 -12 50 16 54 c 26 4 46 -18 40 -42" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      {/* matcha highlighter swoosh */}
      <path d="M26 655 C 70 638, 120 670, 170 646 S 205 636, 212 642" stroke="#D6DF9F" strokeWidth="14" strokeOpacity="0.9" />
      {/* felt-tip scribble */}
      <path d="M34 705 c 12 -16 18 14 30 -2 c 12 -16 18 14 30 -2 c 12 -16 18 14 30 -2 c 12 -16 18 14 30 -2" stroke="#FA841A" strokeWidth="3" />
      {/* little hand star */}
      <path d="M58 755 l6 16 l17 1 l-13 10 l5 16 l-15 -9 l-14 9 l5 -16 l-13 -10 l17 -1 z" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2" />
      {/* loop arrow pointing to the menu */}
      <path d="M190 425 c -20 10 -26 34 -8 40 c 18 6 18 -22 -2 -18 c -18 4 -30 24 -34 44" stroke="#FA841A" strokeWidth="2.5" />
      <path d="M140 487 l6 8 l9 -5" stroke="#FA841A" strokeWidth="2.5" />
      {/* dots like a pen tapping the paper */}
      <circle cx="160" cy="775" r="2.5" fill="currentColor" fillOpacity="0.4" />
      <circle cx="172" cy="783" r="2" fill="currentColor" fillOpacity="0.4" />
      <circle cx="150" cy="791" r="1.8" fill="#FA841A" />
    </svg>
  )
}
