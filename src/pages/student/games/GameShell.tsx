import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SoundToggle } from './kit'

export function GameShell({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-2xl flex-col">
      <div className="top-bar flex items-center gap-3">
        <button onClick={() => nav('/play')} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">{title}</div>
        <div className="text-sm font-bold tabular-nums">{right}</div>
        <SoundToggle />
      </div>
      {children}
    </div>
  )
}

export function GameOver({ big, label, lines, onAgain, celebrate }: { big: ReactNode; label: string; lines?: ReactNode; onAgain: () => void; celebrate?: string }) {
  return (
    <div className="pop my-auto text-center">
      <div className="eyebrow">Game over</div>
      <div className="h-display mt-4 text-8xl tabular-nums">{big}</div>
      <div className="mt-2 font-bold uppercase tracking-wider">{label}</div>
      {celebrate && <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">{celebrate}</div>}
      {lines && <div className="mt-6 text-left">{lines}</div>}
      <div className="mt-8 flex justify-center gap-3">
        <button className="btn btn-primary" onClick={onAgain}>Play again</button>
        <Link to="/play" className="btn btn-ghost">Other games</Link>
      </div>
    </div>
  )
}

export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
