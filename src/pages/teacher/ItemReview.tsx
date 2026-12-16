import { useEffect, useState } from 'react'
import { mcqById, wfById, LETTERS } from '../../lib/items'
import { typeById } from '../../lib/taskTypes'
import { GRAMMAR } from '../../content/grammar'
import { fmtUa } from '../../lib/dates'
import { Explain } from '../../ui/Explain'
import { renderStem } from '../student/train/McqDrill'
import { ChartView } from '../student/train/GapVisuals'
import type { ItemAttempt } from '../../lib/types'

const LETTERS2 = ['E', 'F', 'G', 'H']

const typeLabel = (type: string, id: string) => {
  if (type === 'grammar') return `Граматика · ${GRAMMAR.find((g) => g.items.some((i) => i.id === id))?.title ?? ''}`
  const t = typeById(type)
  return t ? `${t.exam === 'gap' ? 'GAP' : 'Англ.'} · ${t.ua}` : type
}

/** The exercise as the teacher needs it after a mistake: the task, what she chose, what she crossed out, the key. */
export default function ItemReview({ attempt, onClose }: { attempt: ItemAttempt; onClose: () => void }) {
  const [showText, setShowText] = useState(false)
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  const m = mcqById(attempt.item_id)
  const w = wfById(attempt.item_id)
  const [c1, c2] = attempt.answer.split('|').map((x) => (x === '' ? null : Number(x)))
  const result = attempt.correct ? 'Правильно' : attempt.skipped ? 'Пропуск' : 'Помилка'

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 backdrop-blur-md md:items-center" onClick={onClose}>
      <div className="pop flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className={`flex items-center justify-between gap-3 px-5 py-3 text-ink ${attempt.correct ? 'bg-matcha' : 'bg-orange'}`}>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">{m ? typeLabel(m.type, m.id) : 'Словотвір'} · {fmtUa(attempt.day)}</div>
            <div className="h-title text-xl">{result}{attempt.eliminated != null && !attempt.skipped && m && <span className="ml-2 text-sm font-bold">· викреслила {attempt.eliminated} з 4</span>}</div>
          </div>
          <button onClick={onClose} aria-label="Закрити" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {m && (
            <div className="flex flex-col gap-4">
              {(m.passage?.text || m.passage?.parts || m.audio) && (
                <div className="rounded-2xl border border-line p-3">
                  <button className="flex w-full items-center justify-between text-left text-sm font-bold" onClick={() => setShowText(!showText)}>
                    <span>{m.audio ? `🎧 Транскрипт: ${m.audio.title}` : `📄 ${m.passage?.title || 'Текст'}`}{m.gap ? ` · пропуск (${m.gap})` : ''}</span>
                    <span className="text-muted">{showText ? 'сховати' : 'показати'}</span>
                  </button>
                  {showText && (
                    <div className="mt-3 max-h-72 overflow-y-auto text-sm leading-relaxed">
                      {m.audio && m.audio.transcript.map(([who, t], k) => <p key={k} className="mb-1.5"><b>{who}:</b> {t}</p>)}
                      {m.passage?.text && <p className="whitespace-pre-line">{m.passage.text}</p>}
                      {m.passage?.parts && m.passage.parts.map((p, k) => <p key={k} className="mb-1.5"><b>{LETTERS[k]}</b> {p}</p>)}
                    </div>
                  )}
                </div>
              )}
              {m.chart && <div className="rounded-2xl border border-line p-3"><ChartView chart={m.chart} /></div>}
              <div className="text-lg font-semibold leading-snug">{renderStem(m.stem)}</div>
              <Options options={m.options} answer={m.answer} chosen={c1} letters={LETTERS} parts={!!m.passage?.parts} />
              {m.pair && <><div className="text-sm font-bold text-muted">Друга частина (E–H)</div><Options options={m.pair.options} answer={m.pair.answer} chosen={c2 ?? null} letters={LETTERS2} /></>}
              <div className="rounded-2xl bg-card p-4"><Explain text={m.explain} /></div>
            </div>
          )}
          {w && (
            <div className="flex flex-col gap-4">
              <div className="text-lg font-semibold leading-snug">{renderStem(w.sentence)} <span className="font-black">({w.base.toUpperCase()})</span></div>
              <div className="grid gap-2 sm:grid-cols-2">
                {/* a right answer is shown as right (green, not crossed out); only a wrong one is crossed out */}
                <div className={`rounded-2xl border-2 p-3 ${attempt.correct ? 'border-matcha' : 'border-orange'}`}><div className="text-xs font-bold uppercase text-muted">Її відповідь{attempt.correct ? ' ✓' : ''}</div><div className="text-lg font-bold">{!attempt.answer ? 'порожньо' : attempt.correct ? attempt.answer : <s className="decoration-orange decoration-2">{attempt.answer}</s>}</div></div>
                <div className="rounded-2xl border-2 border-matcha bg-matcha/15 p-3"><div className="text-xs font-bold uppercase text-muted">Правильно</div><div className="text-lg font-bold">{w.answers.join(' / ')}</div></div>
              </div>
              <div className="rounded-2xl bg-card p-4"><Explain text={w.explain} /></div>
            </div>
          )}
          {!m && !w && <p className="text-sm text-muted">Цього завдання вже немає в контенті ({attempt.item_id}).</p>}
        </div>
      </div>
    </div>
  )
}

function Options({ options, answer, chosen, letters, parts }: { options: readonly string[]; answer: number; chosen: number | null; letters: readonly string[]; parts?: boolean }) {
  return (
    <ul className="flex flex-col gap-2">
      {options.map((o, k) => {
        const right = k === answer, mine = k === chosen
        return (
          <li key={k} className={`flex items-start gap-3 rounded-2xl border-2 px-3 py-2 ${right ? 'border-matcha bg-matcha/15' : mine ? 'border-orange' : 'border-line'}`}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-black ${right ? 'bg-matcha text-ink' : mine ? 'bg-orange text-ink' : 'border border-line'}`}>{letters[k]}</span>
            <span className={`flex-1 pt-0.5 ${mine && !right ? 'line-through decoration-orange decoration-2' : ''}`}>{parts ? `Part ${letters[k]}` : o}</span>
            {right && <span className="shrink-0 pt-0.5 text-xs font-black">✓ правильна</span>}
            {mine && !right && <span className="shrink-0 pt-0.5 text-xs font-black text-accent">її відповідь</span>}
          </li>
        )
      })}
    </ul>
  )
}
