import type { ReactNode } from 'react'
import type { WfItem } from '../content/wordFormation'
import { theoryOf, POS_UI, type AffixCard, type Pos } from '../content/wfTheory'
import { affixNote } from '../content/affixNotes'
import { gapSignal } from '../lib/gapSignal'
import { Explain, WordDiff } from './Explain'
import { HandUnderline, Marker } from './Ink'

/* The one explanation for a word-formation answer (drill, Growth points, Builder):
   1. the word and what it means · 2. what the suffix adds (the main part — it is what makes the word stick)
   3. the example · 4. “on the test”: why THIS gap needs this part of speech, step by step. */

/** The theory card of an affix (cards may cover several spellings: “-tion / -sion / -ation”). */
export function cardFor(item: WfItem, affix = item.affix ?? ''): AffixCard | undefined {
  return theoryOf(item.group)?.cards.find((c) => c.affix.split(' / ').map((x) => x.trim()).includes(affix))
}

/** The dictionary form of the answer: the game builds “responsibility”, the sentence may need “responsibilities”. */
export function dictForm(item: WfItem): { word: string; plural: boolean } {
  const a = item.answers[0]
  if (item.group === 'noun' && /ies$/.test(a)) return { word: a.replace(/ies$/, 'y'), plural: true }
  if (item.group === 'noun' && /[^s]s$/.test(a) && !/ness$/.test(a)) return { word: a.slice(0, -1), plural: true }
  return { word: a, plural: false }
}

/** The item's own note without its first “base → word (переклад).” part. */
export const testNote = (item: WfItem) => item.explain.replace(/^[^.]*→[^.]*\.\s*/, '').trim()
/** «переклад» from the item's note, if it has one. */
const translation = (item: WfItem) => /«([^»]+)»/.exec(item.explain.split('.')[0])?.[1] ?? null

/** Only endings that are sure for a base word; anything else → no chip rather than a wrong one. */
function basePosOf(w: string): Pos | null {
  const a = w.toLowerCase()
  if (/(tion|sion|ment|ness|ity|ance|ence|ship|hood|ism)$/.test(a)) return 'noun'
  if (/(ive|ous|able|ible|ful|less|ical|ed)$/.test(a)) return 'adj'
  if (/(ify|ise|ize)$/.test(a)) return 'verb'
  return null
}

const PosChip = ({ p }: { p: Pos }) => <span className={`rounded-full px-2 py-0.5 text-xs font-black ${POS_UI[p].cls}`}>{POS_UI[p].ua}</span>

export default function WfFeedback({ item, extra, top }: { item: WfItem; extra?: ReactNode; top?: ReactNode }) {
  const card = cardFor(item)
  const { word, plural } = dictForm(item)
  const ua = translation(item)
  const like = (card?.examples ?? []).filter(([b]) => b.toLowerCase() !== item.base.toLowerCase()).slice(0, 2)
  const to = card?.to && card.to !== 'any' ? card.to : undefined
  const sig = gapSignal(item.sentence, item.answers[0], to)
  const short = !card && item.affix ? affixNote(item.affix) : null
  const rest = testNote(item)
  // the base word's part of speech: from the note (“Прикметник distinct → …”) or the ending; unsure → no chip
  const said = /^(Прикметник|Дієслово|Іменник|Прислівник)/.exec(item.explain)?.[1]
  const basePos: Pos | null = said ? ({ Прикметник: 'adj', Дієслово: 'verb', Іменник: 'noun', Прислівник: 'adv' } as const)[said as 'Прикметник'] : basePosOf(item.base)
  return (
    <div className="flex flex-col gap-4 text-left">
      {/* 1. the word and its meaning */}
      <div className="rounded-2xl bg-card p-4 text-center text-fg">
        <WordDiff base={item.base} target={word} size="md" />
        {ua && <div className="mt-2 text-sm" lang="uk"><b>{word}</b> — {ua}</div>}
      </div>
      {top}

      {/* 2. what the suffix adds: the main part */}
      {card ? (
        <div className="rounded-2xl border border-line p-4 text-sm" lang="uk">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-base">
            <span className="font-black">{item.base.toLowerCase()}</span>{basePos && <PosChip p={basePos} />}
            <span className="font-black text-muted">+</span>
            <span className="rounded-md border-2 border-dashed border-orange px-2 font-black text-accent">{item.affix}</span>
            <span className="font-black text-orange">→</span>
            <span className="font-black">{word}</span><PosChip p={card.to} />
          </div>
          <p className="mt-2 text-base"><b>{item.affix} означає:</b> <HandUnderline>{card.meaning}</HandUnderline>.</p>
          {card.analogy && <p className="mt-1 text-muted">{card.analogy}</p>}
          {like.length > 0 && <p className="mt-2"><b>Так само:</b> {like.map(([b, d]) => `${b} → ${d}`).join(' · ')}</p>}
          {card.note && <p className="mt-1 text-xs text-muted">✎ {card.note}</p>}
          {extra}
        </div>
      ) : short ? (
        <div className="rounded-2xl border border-line p-4 text-sm" lang="uk"><b>{item.affix}:</b> {short}{extra}</div>
      ) : (
        <div className="rounded-2xl border border-line p-4" lang="uk"><Explain text={item.explain} />{extra}</div>
      )}

      {/* 3. the example */}
      <p className="px-1 text-center text-base italic">{item.sentence.replace('___', item.answers[0])}</p>

      {/* 4. on the test: why this part of speech */}
      {(sig || (rest && (card || short))) && (
        <div className="rounded-2xl border-2 border-dashed border-orange/60 bg-orange-100/40 p-4 text-sm text-fg dark:bg-orange/10" lang="uk">
          <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-accent">💡 Зверни увагу на тесті</div>
          {sig ? (<>
            <div className="mb-1.5 font-bold"><Marker>{sig.snippet}</Marker></div>
            <ol className="flex list-decimal flex-col gap-1 pl-5">{sig.lines.map((l, k) => <li key={k}>{l}</li>)}</ol>
          </>) : <Explain text={rest} lead={false} />}
          {plural && <p className="mt-2">У реченні слово стоїть у множині: <b>{item.answers[0]}</b>. На тесті завжди перевір, чи потрібна множина.</p>}
        </div>
      )}
    </div>
  )
}
