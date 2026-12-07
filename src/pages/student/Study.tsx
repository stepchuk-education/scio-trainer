import { useCallback, useEffect, useRef, useState } from 'react'
import { autoSpeak, canSpeak, setAutoSpeak, speak, spoken } from '../../lib/speech'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSession } from '../../app/session'
import { db } from '../../lib/db'
import { useAccess, useLogs, useSettings, useToday } from '../../lib/hooks'
import { allWords, PACKS } from '../../lib/words'
import { buildQueue, type QueueItem, type QueueSet } from '../../lib/queue'
import { currentWeek } from '../../lib/program'
import { wordStats, paceInfo, newWordsOn } from '../../lib/stats'
import { reviewWord, undoReview, type UndoToken } from '../../lib/repo'
import type { ReviewAction, Word, WordProgress } from '../../lib/types'
import { useCardMode } from './useCardMode'
import { WordScheme, isPair } from '../../ui/WordScheme'
import { ModeSwitch } from './Words'
import MoreWords from '../../ui/MoreWords'
import { dailyPortion } from '../../lib/dailyWords'
import { Ua } from '../../ui/kit'

interface Snap { token: UndoToken; deck: QueueItem[]; i: number; tally: Record<string, number> }

export default function Study() {
  const { profile } = useSession()
  const sid = profile!.id
  const [params] = useSearchParams()
  const set = (params.get('set') ?? 'today') as QueueSet
  const pack = params.get('pack') ? Number(params.get('pack')) : undefined
  const today = useToday()
  const settings = useSettings(sid)
  const logs = useLogs(sid)
  const rows = useLiveQuery(() => db.word_progress.where('student_id').equals(sid).toArray(), [sid])
  const custom = useLiveQuery(() => db.custom_words.where('student_id').equals(sid).toArray(), [sid])
  const [mode, setMode] = useCardMode()
  const nav = useNavigate()
  const access = useAccess(sid, profile!.role === 'teacher')

  const [deck, setDeck] = useState<QueueItem[] | null>(null)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [tally, setTally] = useState<Record<string, number>>({})
  const [undo, setUndo] = useState<Snap[]>([])
  // “+5 more” opens a fresh deck (same page, new ?r=)
  const again = params.get('r')
  useEffect(() => { if (again) { setDeck(null); setI(0); setTally({}); setUndo([]); setFlipped(false) } }, [again])
  const progress = useRef(new Map<string, WordProgress>())
  const busy = useRef(false)

  // build the deck once, after data is loaded
  useEffect(() => {
    if (deck || !rows || !custom) return
    const map = new Map(rows.map((r) => [r.word_id, r]))
    progress.current = map
    const words = allWords(custom)
    const week = currentWeek(today, settings.attempt2)
    const portion = dailyPortion(profile!.id, today, logs)
    const packWeek = pack ? PACKS.find((p) => p.pack === pack)?.week ?? 1 : 1
    if (set === 'pack' && !access.isOpen(packWeek)) { setDeck([]); return }
    setDeck(buildQueue({ set, words, map, today, pack, weekN: week?.n ?? null, newLeftToday: portion.left, isOpen: access.isOpen }))
  }, [rows, custom, deck, set, pack, today, settings.attempt2, logs])

  // keep progress snapshot fresh (for undo / prev state)
  useEffect(() => { if (rows) progress.current = new Map(rows.map((r) => [r.word_id, r])) }, [rows])

  const current = deck?.[i]
  const isReview = current?.kind === 'review'

  const act = useCallback(async (action: ReviewAction) => {
    if (!deck || !current || busy.current) return
    busy.current = true
    const token = await reviewWord(sid, current.word.id, action, mode, progress.current.get(current.word.id))
    setUndo((u) => [...u.slice(-30), { token, deck, i, tally }])
    let next = deck
    if (action === 'not_yet' || action === 'review_fail') {
      const seen = deck.filter((d) => d.word.id === current.word.id).length
      if (seen < 3) {
        next = [...deck]
        next.splice(Math.min(i + 4, next.length), 0, { word: current.word, kind: 'again' })
      }
    }
    setDeck(next)
    setTally((t) => ({ ...t, [action]: (t[action] ?? 0) + 1 }))
    setI(i + 1)
    setFlipped(false)
    busy.current = false
  }, [deck, current, i, sid, mode, tally])

  const doUndo = useCallback(async () => {
    const last = undo[undo.length - 1]
    if (!last) return
    await undoReview(last.token)
    setUndo(undo.slice(0, -1))
    setDeck(last.deck); setI(last.i); setTally(last.tally); setFlipped(false)
  }, [undo])

  // keyboard
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); return }
      if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') { e.preventDefault(); void doUndo(); return }
      if (e.key === 'Escape') { nav(-1); return }
      if (!current) return
      if (isReview) {
        if (e.key === '1' || e.key === 'ArrowLeft') void act('review_fail')
        if (e.key === '3' || e.key === 'ArrowRight') void act('review_ok')
      } else {
        if (e.key === '1' || e.key === 'ArrowUp') void act('know')
        if (e.key === '2' || e.key === 'ArrowLeft') void act('not_yet')
        if (e.key === '3' || e.key === 'ArrowRight') void act('learned')
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [act, doUndo, current, isReview, nav])

  if (!deck) return null

  const total = deck.length
  const finished = i >= total

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Закрити">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800">
          <div className="h-full bg-orange transition-all" style={{ width: `${total ? (Math.min(i, total) / total) * 100 : 100}%` }} />
        </div>
        <span className="w-14 text-right text-sm font-bold tabular-nums">{Math.min(i + 1, total)}/{total}</span>
      </div>

      {finished ? (
        <Summary tally={tally} empty={total === 0} onUndo={undo.length ? doUndo : undefined} set={set}
          more={set !== 'mine' && set !== 'review' && dailyPortion(profile!.id, today, logs).left === 0 ? <MoreWords sid={profile!.id} day={today} canAddMore={dailyPortion(profile!.id, today, logs).canAddMore} /> : null} />
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between">
            <span className="eyebrow">{current!.kind === 'review' ? 'Повторення' : current!.kind === 'again' ? 'Ще раз' : 'Нове слово'}{current!.word.pack === 'mine' ? ' · моє слово' : ''}</span>
            <ModeSwitch mode={mode} setMode={setMode} />
          </div>
          <SwipeCard key={`${i}-${current!.word.id}`} flipped={flipped} onFlip={() => setFlipped((f) => !f)}
            onSwipe={(dir) => {
              if (isReview) { if (dir === 'right') void act('review_ok'); if (dir === 'left') void act('review_fail') }
              else { if (dir === 'right') void act('learned'); if (dir === 'left') void act('not_yet'); if (dir === 'up') void act('know') }
            }}
            pair={isPair(current!.word) ? current!.word : undefined}
            front={mode === 'en_ua' ? current!.word.en : current!.word.ua}
            back={mode === 'en_ua' ? current!.word.ua : current!.word.en}
            frontLang={mode === 'en_ua' ? 'en' : 'uk'}
            example={current!.word.example}
            seen={current!.word.seen} />
          {canSpeak() && <SpeakBar en={current!.word.en} example={current!.word.example} showExample={flipped || mode === 'en_ua'} auto={mode === 'en_ua' ? !flipped : flipped} cardKey={`${i}-${current!.word.id}-${flipped ? 1 : 0}`} />}

          <div className="safe-bottom mt-auto">
            {isReview ? (
              <div className="grid grid-cols-2 gap-3">
                <button className="btn btn-primary !min-h-14" onClick={() => void act('review_fail')}>← Забуто <span className="kbd hidden border-ink/30 text-ink md:inline">1</span></button>
                <button className="btn btn-matcha !min-h-14" onClick={() => void act('review_ok')}>Пам’ятаю ✓ <span className="kbd hidden border-ink/30 text-ink md:inline">3</span></button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 md:gap-x-3">
                <button className="btn btn-dark !min-h-14 !px-2" onClick={() => void act('know')}>Знаю <span className="kbd hidden border-bg/30 text-bg md:inline">1</span></button>
                <button className="btn btn-primary !min-h-14 !px-2" onClick={() => void act('not_yet')}>Ще ні <span className="kbd hidden border-ink/30 text-ink md:inline">2</span></button>
                <button className="btn btn-matcha !min-h-14 !px-2" onClick={() => void act('learned')}>Тепер знаю ✓ <span className="kbd hidden border-ink/30 text-ink md:inline">3</span></button>
                <span className="text-center text-[10px] font-semibold leading-tight text-muted" lang="uk">знала раніше — зникне</span>
                <span className="text-center text-[10px] font-semibold leading-tight text-muted" lang="uk">повернеться завтра</span>
                <span className="text-center text-[10px] font-semibold leading-tight text-muted" lang="uk">повтор через 1, 3, 7… днів</span>
              </div>
            )}
            <div className="mt-3 flex items-center justify-between text-xs font-semibold text-muted">
              <span className="flex items-center gap-4"><button disabled={!undo.length} onClick={() => void doUndo()} className="font-bold underline disabled:opacity-30">↶ Назад</button><Link to="/words/how" className="font-bold underline">? How words work</Link></span>
              <span className="hidden md:inline">Пробіл — перевернути · 1 2 3 — відповідь · Z — назад</span>
              <span className="md:hidden" lang="uk">{isReview ? 'Свайп → пам’ятаю · ← забула' : 'Свайп ↑ знаю · ← ще ні · → got it'}</span>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function SwipeCard({ front, back, frontLang, example, seen, flipped, onFlip, onSwipe, pair }: {
  pair?: Word; front: string; back: string; frontLang: 'en' | 'uk'; example?: string; seen?: boolean; flipped: boolean
  onFlip: () => void; onSwipe: (d: 'left' | 'right' | 'up') => void
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [d, setD] = useState({ x: 0, y: 0 })
  const T = 90

  const end = () => {
    if (!start.current) return
    const { x, y } = d
    start.current = null
    if (Math.abs(x) < 8 && Math.abs(y) < 8) onFlip()
    else if (x > T) onSwipe('right')
    else if (x < -T) onSwipe('left')
    else if (y < -T) onSwipe('up')
    setD({ x: 0, y: 0 })
  }
  const hint = d.x > T / 2 ? 'Тепер знаю ✓' : d.x < -T / 2 ? 'Ще ні' : d.y < -T / 2 ? 'Знаю' : ''

  return (
    <div className="relative my-6 flex flex-1 items-center justify-center" style={{ minHeight: '18rem' }}>
      <div
        role="button" tabIndex={-1}
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }}
        onPointerMove={(e) => { if (start.current) setD({ x: e.clientX - start.current.x, y: e.clientY - start.current.y }) }}
        onPointerUp={end}
        onPointerCancel={() => { start.current = null; setD({ x: 0, y: 0 }) }}
        className="pop relative flex h-full min-h-72 w-full cursor-pointer touch-none select-none flex-col items-center justify-center rounded-[2rem] border border-line bg-card p-8 text-center shadow-[0_1px_0_var(--line)]"
        style={{ transform: `translate(${d.x}px, ${Math.min(0, d.y)}px) rotate(${d.x / 25}deg)`, transition: start.current ? 'none' : 'transform .2s' }}
      >
        {seen && <span className="absolute top-5 left-5 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">було в справжньому тесті</span>}
        {hint && <span className="absolute top-5 right-5 rounded-full bg-fg px-3 py-1 text-xs font-bold text-bg">{hint}</span>}
        {pair && frontLang === 'en'
          ? <WordScheme w={pair} big hideUa />
          : <div lang={frontLang} className={`h-title break-words ${front.length > 22 ? 'text-3xl md:text-4xl' : 'text-4xl md:text-6xl'}`}>{front}</div>}
        {flipped ? (
          <div className="pop mt-6 w-full border-t border-line pt-6">
            {pair
              ? frontLang === 'en'
                ? <div lang="uk" className="flex flex-wrap items-baseline justify-center gap-x-3 text-xl font-bold md:text-2xl"><span className="text-muted">{pair.base!.ua}</span><span className="text-orange">→</span><span className="text-accent">{pair.ua}</span></div>
                : <WordScheme w={pair} big />
              : <div lang={frontLang === 'en' ? 'uk' : 'en'} className="text-2xl font-bold text-accent md:text-3xl">{back}</div>}
            {example && <p className="mt-3 text-base italic text-muted">“{example}”</p>}
          </div>
        ) : (
          <div className="mt-6 text-sm font-semibold text-muted">tap to flip <span className="hidden md:inline">· space</span></div>
        )}
      </div>
    </div>
  )
}

function Summary({ tally, empty, onUndo, set, more }: { tally: Record<string, number>; empty: boolean; onUndo?: () => void; set: QueueSet; more?: React.ReactNode }) {
  const learned = (tally.learned ?? 0) + (tally.review_ok ?? 0)
  const known = tally.know ?? 0
  const again = (tally.not_yet ?? 0) + (tally.review_fail ?? 0)
  if (empty) {
    return (
      <div className="pop my-auto text-center">
        <div className="h-display text-5xl">Усе зроблено<span className="text-orange">.</span></div>
        <p className="mt-3 font-semibold">{more ? 'Today’s new words are done.' : 'No cards here right now.'}</p>
        {more && <div className="mx-auto mt-6 flex max-w-sm justify-center text-left">{more}</div>}
        <div className="mt-8 flex justify-center gap-3"><Link to="/" className="btn btn-dark">На Сьогодні</Link><Link to="/play" className="btn btn-ghost">Пограти</Link></div>
      </div>
    )
  }
  return (
    <div className="pop my-auto text-center">
      <div className="eyebrow">Готово</div>
      <div className="h-display mt-3 text-6xl">Чудова робота<span className="text-orange">.</span></div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-matcha p-4 text-ink"><div className="h-display text-4xl">{learned}</div><div className="text-xs font-bold uppercase">тепер знаю</div></div>
        <div className="rounded-3xl bg-fg p-4 text-bg"><div className="h-display text-4xl">{known}</div><div className="text-xs font-bold uppercase">знаю</div></div>
        <div className="rounded-3xl bg-orange p-4 text-ink"><div className="h-display text-4xl">{again}</div><div className="text-xs font-bold uppercase">ще ні</div></div>
      </div>
      {again > 0 && <p className="mt-4 text-sm"><Ua>«Ще ні» — це нормально. Ці слова повернуться завтра.</Ua></p>}
      {more && <div className="mx-auto mt-6 flex max-w-sm justify-center rounded-3xl border border-line p-4 text-left">{more}</div>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-dark">На Сьогодні</Link>
        <Link to="/play" className="btn btn-ghost">Пограти</Link>
        {onUndo && <button className="btn" onClick={onUndo}>↶ Назад last</button>}
      </div>
    </div>
  )
}

/** 🔊 under the card: the word (and its example). New cards are read aloud once when the English side is shown. */
function SpeakBar({ en, example, showExample, auto, cardKey }: { en: string; example?: string; showExample: boolean; auto: boolean; cardKey: string }) {
  const [on, setOn] = useState(autoSpeak())
  useEffect(() => { if (on && auto) { const t = setTimeout(() => speak(spoken(en)), 250); return () => clearTimeout(t) } }, [cardKey]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
      <button onClick={() => speak(spoken(en))} className="rounded-full border border-line px-4 py-1.5 font-bold hover:border-fg" aria-label="Послухати слово">🔊 Слухати</button>
      <button onClick={() => speak(spoken(en), 0.6)} className="rounded-full border border-line px-3 py-1.5 font-bold hover:border-fg" aria-label="Послухати повільно">🐢 Повільно</button>
      {showExample && example && <button onClick={() => speak(example)} className="rounded-full border border-line px-3 py-1.5 font-bold hover:border-fg">🔊 Речення</button>}
      <button onClick={() => { setOn(!on); setAutoSpeak(!on); if (on) window.speechSynthesis.cancel() }} aria-pressed={!on} title={on ? 'Вимкнути озвучку карток' : 'Увімкнути звук'} className={`rounded-full px-3 py-1.5 text-xs font-bold ${on ? 'border border-line text-muted hover:border-fg' : 'bg-fg text-bg'}`}>{on ? '🔇 Без звуку' : '🔇 Звук вимкнено · увімкнути'}</button>
    </div>
  )
}
