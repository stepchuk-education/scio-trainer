import { useEffect, useRef, useState } from 'react'
import { NextUp } from '../../../ui/WeekTodo'
import { useBack } from '../../../ui/Back'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { saveAttempt } from '../../../lib/repo'
import { normalize } from '../../../lib/words'
import type { WfItem } from '../../../content/wordFormation'
import { Ua } from '../../../ui/kit'
import { Explain, FeedbackModal, WordDiff } from '../../../ui/Explain'
import { WF_GROUPS } from '../../../content/wordFormation'

export function checkWf(input: string, item: WfItem): boolean {
  const n = normalize(input)
  return !!n && item.answers.some((a) => normalize(a) === n)
}

interface Res { item: WfItem; typed: string; correct: boolean }

/** Q53–60 style: type the word formed from the CAPITALS. No penalty, ever. */
export default function WfTrainer({ items, title, backTo = '/train', context = 'wf' as const, seconds }: { items: WfItem[]; title: string; backTo?: string; context?: 'wf' | 'review'; seconds?: number }) {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const back = useBack(backTo)
  const [i, setI] = useState(0)
  const [val, setVal] = useState('')
  const [state, setState] = useState<'ask' | 'ok' | 'no'>('ask')
  const [modal, setModal] = useState(false)
  const [results, setResults] = useState<Res[]>([])
  const input = useRef<HTMLInputElement>(null)
  const t0 = useRef(Date.now())
  const item = items[i]
  const [left, setLeft] = useState(seconds ?? 0)
  const timeUp = !!seconds && left <= 0

  useEffect(() => { input.current?.focus() }, [i])
  useEffect(() => {
    if (!seconds || timeUp || i >= items.length) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds, left, timeUp, i, items.length])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (state !== 'ask') { next(); return }
    const typed = val.trim()
    const correct = checkWf(typed, item)
    setState(correct ? 'ok' : 'no')
    setModal(true)
    setResults((r) => [...r, { item, typed, correct }])
    await saveAttempt(sid, { item_id: item.id, answer: typed, correct, skipped: !typed, eliminated: null, time_ms: Date.now() - t0.current, context })
  }

  function next() { setModal(false); setI(i + 1); setVal(''); setState('ask'); t0.current = Date.now(); setTimeout(() => input.current?.focus(), 0) }

  if (!items.length) return <div className="py-16 text-center"><div className="h-display text-5xl">Усе зроблено<span className="text-orange">.</span></div><Link to={backTo} className="btn btn-primary mt-8">Back</Link></div>

  if (i >= items.length || timeUp) {
    const c = results.filter((r) => r.correct).length
    const filled = results.filter((r) => r.typed).length
    return (
      <div className="pop mx-auto max-w-2xl py-6">
        <div className="eyebrow">{title}</div>
        {seconds && <p className="mt-2 font-semibold">{timeUp ? `Time’s up — ${results.length} of ${items.length} answered.` : `Finished with ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} to spare.`} <Ua>{timeUp ? 'На тесті порожні 53–60 — втрачені безкоштовні бали. Спробуй швидше вписувати здогадку.' : 'Чудовий темп для 53–60.'}</Ua></p>}
        <div className="mt-3 flex items-end gap-4"><div className="h-display text-8xl tabular-nums">{c}/{seconds ? items.length : results.length}</div><div className="pb-3 font-bold">правильно<br /><span className="text-sm text-muted">no penalty — like Q53–60</span></div></div>
        {c === results.length && <div className="mt-6 rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">{c}/{c} in word formation — that’s {c} free points on the test ✓</div>}
        {filled === results.length && c < results.length && <p className="mt-4 font-semibold">Усі пропуски заповнено — саме так треба в 53–60. <Ua>Порожніх не залишила ✓</Ua></p>}
        {results.some((r) => !r.correct) && (
          <div className="mt-6 rounded-3xl border border-line p-4">
            <div className="eyebrow mb-2">Робота над помилками</div>
            <ul className="space-y-3 text-sm">
              {results.filter((r) => !r.correct).map((r) => (
                <li key={r.item.id}>
                  <div><span className="text-muted">{r.item.base} →</span> <b>{r.item.answers[0]}</b>{r.typed && <span className="text-muted"> (ти: <s>{r.typed}</s>)</span>}</div>
                  <div className="text-muted" lang="uk">{r.item.explain}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mx-auto mt-8 max-w-md"><NextUp /></div>
        <div className="mt-4 flex flex-wrap gap-3"><Link to={backTo} className="btn btn-dark">Готово</Link><button className="btn btn-ghost" onClick={() => nav(0)}>Ще набір</button></div>
      </div>
    )
  }

  const [before, after] = item.sentence.split('___')
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-2xl flex-col">
      <div className="flex items-center gap-3">
        <button onClick={() => back()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Закрити">✕</button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{title}</div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange transition-all" style={{ width: `${(i / items.length) * 100}%` }} /></div>
        </div>
        {!seconds && <Link to={`/train/theory/${item.group}`} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-bold">📘 Теорія</Link>}
        <span className="text-sm font-bold tabular-nums">{seconds ? <span className={left <= 30 ? 'text-orange-700' : ''}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} · </span> : null}{i + 1}/{items.length}</span>
      </div>

      <form onSubmit={submit} className="my-auto flex flex-col gap-6 py-8">
        <div className="eyebrow">Утвори від слова великими літерами слово, що підходить у пропуск</div>
        <p className="text-2xl font-semibold leading-snug md:text-3xl">
          {before}
          <span className={`mx-1 inline-block min-w-24 border-b-2 px-1 ${state === 'ok' ? 'border-matcha text-[#5d6b16] dark:text-matcha' : state === 'no' ? 'border-orange-700 text-accent' : 'border-fg text-accent'}`}>
            {state === 'ask' ? (val || ' ') : item.answers[0]}
          </span>
          {after} <span className="whitespace-nowrap font-black text-accent">({item.base})</span>
        </p>
        <input ref={input} className={`field text-center text-2xl ${state === 'ok' ? '!border-matcha bg-matcha-100' : state === 'no' ? 'shake !border-orange-700' : ''}`}
          value={val} onChange={(e) => state === 'ask' && setVal(e.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="type the word" />
        {state !== 'ask' && !modal && (
          <button type="button" onClick={() => setModal(true)} className={`rounded-2xl p-3 text-left font-bold ${state === 'ok' ? 'bg-matcha-100 text-ink' : 'bg-orange-100 text-ink'}`}>
            {state === 'ok' ? 'Правильно ✓' : `Відповідь: ${item.answers.join(' / ')}`} <span className="font-semibold underline">· показати схему</span>
          </button>
        )}
        <div className="flex items-center gap-3">
          <button className="btn btn-primary !px-8">{state === 'ask' ? (val.trim() ? 'Перевірити' : 'Пропустити') : 'Далі →'} <span className="kbd hidden border-ink/30 text-ink md:inline">Enter</span></button>
          {state === 'ask' && <span className="text-xs text-muted" lang="uk">Не знаєш — все одно впиши здогадку: тут штрафу немає.</span>}
        </div>
      </form>

      {modal && state !== 'ask' && (
        <FeedbackModal tone={state === 'ok' ? 'ok' : val.trim() ? 'no' : 'skip'} onNext={next} onClose={() => setModal(false)}
          title={state === 'ok' ? 'Правильно ✓' : val.trim() ? 'Помилка' : 'Пропущено — ось відповідь'}>
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl bg-card p-4 text-fg"><WordDiff base={item.base} target={item.answers[0]} /></div>
            {state === 'no' && val.trim() && <p className="text-center text-sm font-semibold">Ти написав(-ла): <s className="decoration-orange-700 decoration-2">{val.trim()}</s></p>}
            {item.answers.length > 1 && <p className="text-center text-sm font-semibold">Також підходить: <b>{item.answers.slice(1).join(', ')}</b></p>}
            <Explain text={item.explain} />
            <p className="rounded-2xl border border-line p-3 text-base italic">{item.sentence.replace('___', item.answers[0])}</p>
            <Link to={`/train/theory/${item.group}`} className="self-start rounded-full border border-line px-4 py-2 text-sm font-bold">📘 Theory: {WF_GROUPS[item.group].en} →</Link>
          </div>
        </FeedbackModal>
      )}
    </div>
  )
}
