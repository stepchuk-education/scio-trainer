import { diffWord } from './Explain'
import { POS_UI } from '../content/wfTheory'
import type { Word } from '../lib/types'

type P = NonNullable<Word['pos']>

export function PosChip({ pos, small }: { pos: P; small?: boolean }) {
  return <span className={`inline-block rounded-full px-2 font-bold uppercase tracking-wide ${small ? 'text-[10px] leading-4' : 'py-0.5 text-[11px]'} ${POS_UI[pos].cls}`}>{POS_UI[pos].en}</span>
}

export const isPair = (w: Word) => w.en.includes('→') && !!w.base && !!w.pos
export const pairParts = (w: Word) => w.en.split('→').map((s) => s.trim()) as [string, string]

/** Coloured word with removed (struck) or added (orange) letters. */
function Painted({ base, target, side }: { base: string; target: string; side: 'from' | 'to' }) {
  const d = diffWord(base, target)[side]
  return <>{d.map((s, k) => s.k === 'keep' ? <span key={k}>{s.t}</span>
    : s.k === 'del' ? <span key={k} className="text-orange-700 line-through decoration-2 dark:text-[#ff7a4a]">{s.t}</span>
    : <span key={k} className="rounded bg-orange px-0.5 text-ink">{s.t}</span>)}</>
}

/** Full scheme: base word (POS, translation) → new word (POS, translation), with the change highlighted. */
export function WordScheme({ w, big, hideUa }: { w: Word; big?: boolean; hideUa?: boolean }) {
  const [a, b] = pairParts(w)
  const size = big ? 'text-3xl md:text-4xl' : 'text-base'
  const col = (word: React.ReactNode, pos: P, ua: string) => (
    <div className={`flex min-w-0 flex-col ${big ? 'items-center gap-1.5' : 'gap-0.5'}`}>
      <span className={`h-title break-words ${size}`} lang="en">{word}</span>
      <span className="flex flex-wrap items-center gap-1.5"><PosChip pos={pos} small={!big} />{!hideUa && <span lang="uk" className={`${big ? 'text-base' : 'text-xs'} font-semibold text-muted`}>{ua}</span>}</span>
    </div>
  )
  return (
    <div className={big ? 'flex flex-col items-center gap-3 md:flex-row md:gap-6' : 'grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2'}>
      {col(<Painted base={a} target={b} side="from" />, w.base!.pos, w.base!.ua)}
      <span className={`font-black text-orange ${big ? 'text-3xl' : 'pt-0.5'}`}>→</span>
      {col(<Painted base={a} target={b} side="to" />, w.pos!, w.ua)}
    </div>
  )
}
