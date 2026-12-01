import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function Ua({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span lang="uk" className={`ua ${className}`}>{children}</span>
}

export function PageHead({ eyebrow, title, ua, right }: { eyebrow?: string; title: ReactNode; ua?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="h-display text-4xl md:text-6xl">{title}</h1>
        {ua && <p className="mt-2 text-sm"><Ua>{ua}</Ua></p>}
      </div>
      {right}
    </header>
  )
}

export function Card({ children, className = '', tone = 'card' }: { children: ReactNode; className?: string; tone?: 'card' | 'orange' | 'matcha' | 'ink' | 'line' | 'grey' }) {
  const tones = {
    card: 'bg-card border border-line',
    orange: 'bg-orange text-ink',
    matcha: 'bg-matcha text-ink',
    ink: 'bg-fg text-bg',
    line: 'border border-line',
    grey: 'bg-[#a8a8a4] text-ink',
  }
  return <div className={`rounded-3xl p-5 ${tones[tone]} ${className}`}>{children}</div>
}

export function Stat({ value, label, ua }: { value: ReactNode; label: string; ua?: string }) {
  return (
    <div>
      <div className="h-display text-4xl tabular-nums">{value}</div>
      <div className="mt-1 text-xs font-bold uppercase tracking-wider">{label}</div>
      {ua && <div className="text-xs opacity-70" lang="uk">{ua}</div>}
    </div>
  )
}

export function Bar({ parts, className = '' }: { parts: Array<{ value: number; color: string; label?: string }>; className?: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  return (
    <div className={`flex h-2.5 w-full overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800 ${className}`}>
      {parts.map((p, i) => (
        <div key={i} title={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} />
      ))}
    </div>
  )
}

export function Tile({ to, title, ua, meta, tone = 'card', onClick, attention }: { to?: string; title: string; ua?: string; meta?: ReactNode; tone?: 'card' | 'orange' | 'matcha' | 'ink' | 'grey'; onClick?: () => void; attention?: boolean }) {
  const inner = (
    <Card tone={tone} className={`flex h-full flex-col justify-between gap-6 transition-transform hover:-translate-y-0.5 ${attention ? 'attn' : ''}`}>
      <div>
        <div className="flex items-start justify-between gap-2"><div className="h-title text-xl">{title}</div>{attention && <span className="shrink-0 rounded-full border border-current px-2 text-[11px] font-black uppercase tracking-wider">Try this</span>}</div>
        {ua && <div className="mt-1 text-sm opacity-75" lang="uk">{ua}</div>}
      </div>
      {meta && <div className="text-sm font-semibold">{meta}</div>}
    </Card>
  )
  if (to) return <Link to={to} className="block">{inner}</Link>
  return <button onClick={onClick} className="block w-full text-left">{inner}</button>
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-3xl border border-dashed border-line p-8 text-center text-muted">{children}</div>
}

export function Pill({ children, tone = 'line' }: { children: ReactNode; tone?: 'line' | 'orange' | 'matcha' }) {
  const t = { line: 'border border-line', orange: 'bg-orange-100 text-orange-700', matcha: 'bg-matcha-100 text-ink' }[tone]
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${t}`}>{children}</span>
}
