import { useCallback, useEffect, useRef, useState } from 'react'
import { autoSpeak, canSpeak, playWord, setAutoSpeak, speakParts } from '../../lib/speech'
import { sfx } from './games/kit'
import Rounds from './Rounds'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSession } from '../../app/session'
import { db } from '../../lib/db'
import { useAccess, useAttempts, useGames, useLogs, useSettings, useToday } from '../../lib/hooks'
import { growthPoints } from '../../lib/practice'
import { reviewWf } from '../../lib/items'
import { NORM } from '../../lib/norms'
import { fixIds, pullUp, troubleIds } from '../../lib/pullUp'
import { buildQueue, type QueueItem, type QueueSet } from '../../lib/queue'
import { currentWeek } from '../../lib/program'
import { wordStats, paceInfo, newWordsOn } from '../../lib/stats'
import { reviewWord, undoReview, type UndoToken } from '../../lib/repo'
import type { ReviewAction, Word, WordProgress } from '../../lib/types'
import { useCardMode } from './useCardMode'
import { WordScheme, isPair } from '../../ui/WordScheme'
import { ModeSwitch } from './Words'
import MoreWords from '../../ui/MoreWords'
import { dailyPortion, perDayOf } from '../../lib/dailyWords'
import { Ua } from '../../ui/kit'
import { LevelChip } from '../../ui/LevelChip'
import DictSort from './DictSort'
import { dictFor, dictQueue, dictWord, weekFocus, withDict } from '../../lib/dictionary'
import { planOf, wordsOf } from '../../lib/wordPlan'
import { mathWordsToday } from '../../lib/mathWords'
import { readInfo } from '../../lib/info'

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
  const attempts = useAttempts(sid)
  const games = useGames(sid)

  const [deck, setDeck] = useState<QueueItem[] | null>(null)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [tally, setTally] = useState<Record<string, number>>({})
  const [undo, setUndo] = useState<Snap[]>([])
  const [info, setInfo] = useState(false)
  const [fresh, setFresh] = useState<Word[]>([])
  const [roundsDone, setRoundsDone] = useState(false)
  const [dict, setDict] = useState<Word[] | null>(null)
  const [dictGoal, setDictGoal] = useState(0)
  const [sorted, setSorted] = useState(false)
  const [sound, setSound] = useState(autoSpeak())
  const toggleSound = () => { const on = !sound; setSound(on); setAutoSpeak(on); if (!on) window.speechSynthesis?.cancel() }
  // “+5 more” opens a fresh deck (same page, new ?r=)
  const again = params.get('r')
  useEffect(() => { if (again) { setDeck(null); setI(0); setTally({}); setUndo([]); setFlipped(false); setFresh([]); setRoundsDone(false); setDict(null); setSorted(false) } }, [again])
  const progress = useRef(new Map<string, WordProgress>())
  const busy = useRef(false)

  // build the deck once, after data is loaded
  useEffect(() => {
    if (deck || !rows || !custom || ((set === 'fix' || set === 'today') && !attempts)) return
    const map = new Map(rows.map((r) => [r.word_id, r]))
    progress.current = map
    const { plan, tests, packs } = planOf(settings)
    const words = withDict(wordsOf(packs, custom), map)
    const week = currentWeek(today, settings.attempt2)
    const portion = dailyPortion(profile!.id, today, logs, perDayOf(settings))
    const packWeek = pack ? packs.find((p) => p.pack === pack)?.week ?? 1 : 1
    if ((set === 'pack' || set === 'weak') && !access.isOpen(packWeek)) { setDeck([]); return }
    // words of the base not in her packs, on the week's theme: when the pack has no new words left
    const have = new Set(words.map((w) => w.id))
    const reserve = () => dictQueue(dictFor(profile!.role === 'teacher' ? 'both' : tests), map, weekFocus(week?.n)).filter((d) => !have.has(d.id)).map(dictWord)
    const sortFirst = plan === 'v2' && (set === 'today' || set === 'pack')
    // v2: every new word goes through “know it?” first, so the portion counts words she really did not know
    const q = buildQueue({ set, words, map, today, pack, ids: set === 'fix' ? fixIds(pullUp({ words, packs, progress: map, attempts: attempts ?? [], marks: new Map(), weekN: week?.n ?? 99 })) : undefined, weekN: week?.n ?? null, newLeftToday: sortFirst ? 1000 : portion.left, isOpen: access.isOpen })
    // yesterday's words (reviews, “not yet”) first; the new ones are learned in three rounds afterwards.
    // Every daily session also brings back up to 5 words that keep escaping her (not yet / forgotten / failed in the workout)
    const inDeck = new Set(q.map((x) => x.word.id))
    const byId = new Map(words.map((w) => [w.id, w]))
    const trouble: QueueItem[] = set === 'today'
      ? troubleIds(pullUp({ words, packs, progress: map, attempts: attempts ?? [], marks: new Map(), weekN: week?.n ?? 99 }), logs, attempts ?? [])
        .filter((id) => !inDeck.has(id) && byId.has(id) && map.get(id)?.status !== 'known').slice(0, 5).map((id) => ({ word: byId.get(id)!, kind: 'review' as const }))
      : []
    setDeck([...q.filter((x) => x.kind !== 'new'), ...trouble])
    // GAP maths: 2 new words of the maths tasks a day (from week 5), learned in the same three rounds
    const maths = set === 'today' ? mathWordsToday(map, today, settings.attempt2, profile!.role === 'teacher' ? 'both' : tests).filter((d) => !have.has(d.id)).map(dictWord) : []
    const freshQ = q.filter((x) => x.kind === 'new').map((x) => x.word)
    if (sortFirst) {
      setFresh(maths)
      if (portion.left > 0) { setDictGoal(portion.left); setDict([...freshQ, ...reserve()].filter((w) => !maths.some((m) => m.id === w.id)).slice(0, portion.left * 10)) }
      return
    }
    setFresh([...freshQ, ...maths])
    // the week's pack has fewer new words than today's portion (she knew many, or the pack is done):
    // the rest comes from the word base, on the week's theme — sorted first (“I know it” is checked), then learned with the others
    const need = set === 'today' ? portion.left - freshQ.length : 0
    if (need > 0) { setDictGoal(need); setDict(reserve().slice(0, need * 8)) }
  }, [rows, custom, deck, set, pack, today, settings.attempt2, logs, attempts === undefined])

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
  if (i >= total && dict && dict.length > 0 && !sorted) {
    return <DictSort sid={sid} candidates={dict} goal={dictGoal} onDone={(f, k) => { setFresh((x) => [...x, ...f]); setTally((x) => ({ ...x, know: (x.know ?? 0) + k })); setSorted(true) }} />
  }
  const finished = i >= total && (roundsDone || fresh.length === 0)

  // after yesterday's words: the new ones, in three rounds
  if (i >= total && fresh.length > 0 && !roundsDone) {
    return <Rounds sid={sid} words={fresh} progress={progress.current} sound={sound} toggleSound={toggleSound} label={set === 'weak' ? `Finish pack ${pack}` : set === 'fix' ? 'Підтягнути' : undefined}
      onDone={(t) => { setTally((x) => ({ ...x, learned: (x.learned ?? 0) + t.learned, know: (x.know ?? 0) + t.know, not_yet: (x.not_yet ?? 0) + t.not_yet })); setRoundsDone(true) }} />
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="top-bar flex items-center gap-2">
        <button onClick={() => nav(-1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800">
          <div className="h-full bg-orange transition-all" style={{ width: `${total ? (Math.min(i, total) / total) * 100 : 100}%` }} />
        </div>
        {total > 0 && <span className="w-12 text-right text-sm font-bold tabular-nums">{Math.min(i + 1, total)}/{total}</span>}
        <IconBtn label="Undo the last card" disabled={!undo.length} onClick={() => void doUndo()}>↶</IconBtn>
        {canSpeak() && <IconBtn label={sound ? 'Sound on — tap to mute' : 'Muted — tap for sound'} onClick={toggleSound}>{sound ? '🔊' : '🔇'}</IconBtn>}
        <IconBtn label="How cards work" onClick={() => setInfo(true)}>i</IconBtn>
      </div>

      {finished ? (
        <Summary tally={tally} empty={total === 0 && fresh.length === 0} onUndo={undo.length ? doUndo : undefined} set={set}
          next={set === 'today' ? <NextSteps wf={growthPoints(reviewWf().filter((x) => access.isOpen(x.week)), attempts ?? []).length} gameMin={Math.round(games.filter((g) => g.day === today).reduce((m, g) => m + Math.min(10, (g.duration_s || 180) / 60), 0))} /> : null}
          more={set !== 'mine' && set !== 'review' && set !== 'weak' && set !== 'fix' && dailyPortion(profile!.id, today, logs, perDayOf(settings)).left === 0 ? <MoreWords sid={profile!.id} day={today} canAddMore={dailyPortion(profile!.id, today, logs, perDayOf(settings)).canAddMore} /> : null} />
      ) : (
        <>
          <div className="mt-4 flex items-center justify-between">
            <span className="eyebrow">{fresh.length ? 'Yesterday’s words' : current!.kind === 'review' ? 'Review' : 'Once more'} · {i + 1}/{total}{current!.word.pack === 'mine' ? ' · my word' : ''}</span>
            <ModeSwitch mode={mode} setMode={setMode} />
          </div>
          {fresh.length > 0 && i === 0 && <p className="mt-1 text-xs text-muted" lang="uk">Спершу коротко повторимо вчорашні слова — потім {fresh.length} нових.</p>}
          <FlipCard key={`${i}-${current!.word.id}`} flipped={flipped} sound={sound}
            onFlip={() => setFlipped((f) => !f)}
            onSwipe={(dir) => {
              if (isReview) { if (dir === 'right') void act('review_ok'); if (dir === 'left') void act('review_fail') }
              else { if (dir === 'right') void act('learned'); if (dir === 'left') void act('not_yet'); if (dir === 'up') void act('know') }
            }}
            isReview={isReview}
            word={current!.word} mode={mode} />

          <div className="safe-bottom mt-auto pb-2">
            {fresh.length > 0 && <div className="mb-2 flex justify-end"><button onClick={() => { setI(total); setFlipped(false) }} className="text-xs font-bold text-muted underline">Skip to new words →</button></div>}
            {isReview ? (
              <div className="grid grid-cols-2 gap-3">
                <button className="btn btn-primary !min-h-14" onClick={() => void act('review_fail')}>Forgot <span className="kbd hidden border-ink/30 text-ink md:inline">1</span></button>
                <button className="btn btn-matcha !min-h-14" onClick={() => void act('review_ok')}>Still know ✓ <span className="kbd hidden border-ink/30 text-ink md:inline">3</span></button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 md:gap-3">
                <button className="btn btn-dark !min-h-14 !px-2" onClick={() => void act('know')}>Know it <span className="kbd hidden border-bg/30 text-bg md:inline">1</span></button>
                <button className="btn btn-primary !min-h-14 !px-2" onClick={() => void act('not_yet')}>Not yet <span className="kbd hidden border-ink/30 text-ink md:inline">2</span></button>
                <button className="btn btn-matcha !min-h-14 !px-2" onClick={() => void act('learned')}>Got it now ✓ <span className="kbd hidden border-ink/30 text-ink md:inline">3</span></button>
              </div>
            )}
          </div>
        </>
      )}
      {info && <CardsInfo review={isReview} onClose={() => setInfo(false)} />}
    </div>
  )
}

/** Small round button for the top bar: undo, sound, info. */
export function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-base font-black transition hover:border-fg disabled:opacity-30">
      {children}
    </button>
  )
}

/** ⓘ: everything the old hints under the card said, in one quiet place. */
export function CardsInfo({ review, onClose }: { review: boolean; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-black/50 p-3 md:place-items-center" onClick={onClose}>
      <div className="pop w-full max-w-md rounded-3xl bg-bg p-5 text-sm shadow-2xl ring-1 ring-line" onClick={(e) => e.stopPropagation()} lang="uk">
        <div className="flex items-start justify-between gap-3">
          <div className="h-title text-xl">How cards work</div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-line" aria-label="Close">✕</button>
        </div>
        <p className="mt-2 text-muted">Тапни картку — вона перевернеться. Потім обери, як ти знаєш слово (або свайпни картку).</p>
        <p className="mt-2 text-muted">Спершу — вчорашні слова (≈ 5 хв, можна пропустити). Потім нові у <b className="text-fg">три кола</b>: знайомство й повтор уголос → згадати переклад → навпаки, з української. Слово вивчене після двох правильних відповідей; ті, що ще не трималися, повертаються. Разом ≈ 20 хв.</p>
        <ul className="mt-4 space-y-2.5">
          {review ? (<>
            <li><b className="rounded-full bg-orange px-2 py-0.5 text-ink">Forgot</b> · свайп ← — слово повернеться скоро</li>
            <li><b className="rounded-full bg-matcha px-2 py-0.5 text-ink">Still know ✓</b> · свайп → — наступний повтор пізніше</li>
          </>) : (<>
            <li><b className="rounded-full bg-fg px-2 py-0.5 text-bg">Know it</b> · свайп ↑ — знала раніше, слово зникне</li>
            <li><b className="rounded-full bg-orange px-2 py-0.5 text-ink">Not yet</b> · свайп ← — повернеться ще раз сьогодні й завтра</li>
            <li><b className="rounded-full bg-matcha px-2 py-0.5 text-ink">Got it now ✓</b> · свайп → — вивчила, повтор через 1, 3, 7… днів</li>
          </>)}
          <li><b>↶</b> — скасувати останню картку · <b>🔊</b> — звук і автоозвучка</li>
        </ul>
        <p className="mt-4 hidden text-xs text-muted md:block">Клавіші: Space — перевернути · 1 2 3 — відповідь · Z — скасувати</p>
        <p className="mt-3 text-xs text-muted">Голос — той, що є на телефоні. На iPhone природніший голос можна завантажити: Налаштування → Універсальний доступ → Усний контент → Голоси → English → Serena або Daniel (Enhanced).</p>
        <Link to="/words/how" className="mt-4 inline-block font-bold underline">How words work →</Link>
      </div>
    </div>
  )
}

/** A real card: tap and it turns over (3D), with a soft flip sound; drag to answer. 🔊 sits on the card. */
export function FlipCard({ word, mode, flipped, sound, isReview, onFlip, onSwipe }: {
  word: Word; mode: 'en_ua' | 'ua_en'; flipped: boolean; sound: boolean; isReview: boolean
  onFlip: () => void; onSwipe: (d: 'left' | 'right' | 'up') => void
}) {
  const start = useRef<{ x: number; y: number } | null>(null)
  const [d, setD] = useState({ x: 0, y: 0 })
  const T = 90
  const pair = isPair(word) ? word : undefined
  const enFront = mode === 'en_ua'

  // read the English side aloud when it shows (if sound is on)
  useEffect(() => {
    if (!sound || !canSpeak()) return
    const showsEn = enFront ? !flipped : flipped
    if (!showsEn) return
    const t = setTimeout(() => playWord(word), flipped ? 380 : 250)
    return () => clearTimeout(t)
  }, [flipped]) // eslint-disable-line react-hooks/exhaustive-deps

  const flip = () => { if (sound) sfx('flip'); onFlip() }
  const end = () => {
    if (!start.current) return
    const { x, y } = d
    start.current = null
    if (Math.abs(x) < 8 && Math.abs(y) < 8) flip()
    else if (x > T) onSwipe('right')
    else if (x < -T) onSwipe('left')
    else if (y < -T && !isReview) onSwipe('up')
    setD({ x: 0, y: 0 })
  }
  const hint = d.x > T / 2 ? (isReview ? 'Still know ✓' : 'Got it now ✓') : d.x < -T / 2 ? (isReview ? 'Forgot' : 'Not yet') : d.y < -T / 2 && !isReview ? 'Know it' : ''
  const hintCls = d.x > T / 2 ? 'bg-matcha text-ink' : d.x < -T / 2 ? 'bg-orange text-ink' : 'bg-fg text-bg'

  const say = (e: React.SyntheticEvent, what: 'word' | 'example') => {
    e.stopPropagation()
    if (what === 'example' && word.example) speakParts([word.example]); else playWord(word)
  }
  const Speak = ({ what }: { what: 'word' | 'example' }) => (canSpeak() || typeof Audio !== 'undefined')
    ? <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => say(e, what)} aria-label={what === 'word' ? 'Listen to the word' : 'Listen to the sentence'}
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full border border-line bg-bg/70 text-base hover:border-fg">🔊</button>
    : null

  const english = pair ? <WordScheme w={pair} big hideUa /> : <div lang="en" className={`h-title break-words ${word.en.length > 22 ? 'text-3xl md:text-4xl' : 'text-4xl md:text-6xl'}`}>{word.en}</div>
  const ukrainian = pair
    ? <div lang="uk" className="flex flex-wrap items-baseline justify-center gap-x-3 text-2xl font-bold md:text-3xl"><span className="text-muted">{pair.base!.ua}</span><span className="text-orange">→</span><span className="text-accent">{pair.ua}</span></div>
    : <div lang="uk" className={`h-title break-words text-accent ${word.ua.length > 26 ? 'text-2xl md:text-3xl' : 'text-3xl md:text-5xl'}`}>{word.ua}</div>
  const face = 'absolute inset-0 flex flex-col items-center justify-center rounded-[2rem] border border-line bg-card p-7 text-center [backface-visibility:hidden]'

  return (
    <div className="relative my-5 flex flex-1 items-center justify-center [perspective:1400px]">
      <div
        role="button" tabIndex={-1} aria-label="Flip the card"
        onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }}
        onPointerMove={(e) => { if (start.current) setD({ x: e.clientX - start.current.x, y: e.clientY - start.current.y }) }}
        onPointerUp={end}
        onPointerCancel={() => { start.current = null; setD({ x: 0, y: 0 }) }}
        className="pop relative h-[min(26rem,52dvh)] w-full cursor-pointer touch-none select-none"
        style={{ transform: `translate(${d.x}px, ${Math.min(0, d.y)}px) rotate(${d.x / 25}deg)`, transition: start.current ? 'none' : 'transform .2s' }}
      >
        <div className="relative h-full w-full [transform-style:preserve-3d]" style={{ transform: `rotateY(${flipped ? 180 : 0}deg)`, transition: 'transform .55s cubic-bezier(.3,.7,.3,1)' }}>
          {/* front */}
          <div className={face}>
            {word.seen && <span className="absolute left-5 top-5 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">seen in a real test</span>}
            {word.level && <LevelChip level={word.level} className="absolute left-5 top-5" />}
            {enFront && <Speak what="word" />}
            {enFront ? english : ukrainian}
            <span className="absolute bottom-5 text-xs font-semibold text-muted">tap to flip</span>
          </div>
          {/* back */}
          <div className={`${face} [transform:rotateY(180deg)]`}>
            <Speak what="word" />
            {enFront ? ukrainian : english}
            {!enFront && !pair && <div lang="uk" className="mt-3 text-base font-semibold text-muted">{word.ua}</div>}
            {enFront && <div className="mt-3 text-base font-semibold text-muted">{word.en}</div>}
            {word.example && (
              <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => say(e, 'example')} className="mt-5 max-w-sm text-base italic text-muted underline decoration-line decoration-dotted underline-offset-4">“{word.example}” 🔊</button>
            )}
          </div>
        </div>
        {hint && <span className={`absolute left-1/2 top-4 z-10 -translate-x-1/2 rounded-full px-3 py-1 text-xs font-black shadow ${hintCls}`}>{hint}</span>}
      </div>
    </div>
  )
}

/** After the daily cards: the two short things that make the words stick — a game, and a few word-formation mistakes. */
function NextSteps({ wf, gameMin }: { wf: number; gameMin: number }) {
  const left = Math.max(0, NORM.gamesDaily - gameMin)
  return (
    <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2 text-left">
      <div className="text-[11px] font-bold uppercase tracking-wider text-muted">Next · закріпити</div>
      <Link to="/play" className={`flex items-center justify-between gap-3 rounded-2xl p-3 font-bold ${left ? 'bg-orange text-ink' : 'border border-line'}`}>
        <span>▶ Play a game{left ? ` · ${left} min` : ' ✓'}<span className="block text-xs font-semibold opacity-80" lang="uk">{left ? `сьогодні ${gameMin} з ${NORM.gamesDaily} хв — ігри закріплюють слова` : `сьогодні вже ${gameMin} хв — норма є`}</span></span><span>→</span>
      </Link>
      {wf > 0 && (
        <Link to="/train/review/go?kind=wf&n=3&back=/" className="flex items-center justify-between gap-3 rounded-2xl border-2 border-orange p-3 font-bold">
          <span>Word formation · 3 sentences<span className="block text-xs font-semibold text-muted" lang="uk">≈ 2 хв · з твоїх помилок (усього {wf})</span></span><span>→</span>
        </Link>
      )}
    </div>
  )
}

function Summary({ tally, empty, onUndo, set, more, next }: { tally: Record<string, number>; empty: boolean; onUndo?: () => void; set: QueueSet; more?: React.ReactNode; next?: React.ReactNode }) {
  const learned = (tally.learned ?? 0) + (tally.review_ok ?? 0)
  const known = tally.know ?? 0
  const again = (tally.not_yet ?? 0) + (tally.review_fail ?? 0)
  if (empty) {
    return (
      <div className="pop my-auto text-center">
        <div className="h-display text-5xl">All clear<span className="text-orange">.</span></div>
        <p className="mt-3 font-semibold">{more ? 'Today’s new words are done.' : 'No cards here right now.'}</p>
        {more && <div className="mx-auto mt-6 flex max-w-sm justify-center text-left">{more}</div>}
        {next}
        <div className="mt-8 flex justify-center gap-3"><Link to="/" className="btn btn-dark">Back to Today</Link><Link to="/play" className="btn btn-ghost">Play a game</Link></div>
      </div>
    )
  }
  return (
    <div className="pop my-auto text-center">
      <div className="eyebrow">Session done</div>
      <div className="h-display mt-3 text-6xl">Nice work<span className="text-orange">.</span></div>
      <div className="mt-8 grid grid-cols-3 gap-3">
        <div className="rounded-3xl bg-matcha p-4 text-ink"><div className="h-display text-4xl">{learned}</div><div className="text-xs font-bold uppercase">learned</div></div>
        <div className="rounded-3xl bg-fg p-4 text-bg"><div className="h-display text-4xl">{known}</div><div className="text-xs font-bold uppercase">knew it</div></div>
        <div className="rounded-3xl bg-orange p-4 text-ink"><div className="h-display text-4xl">{again}</div><div className="text-xs font-bold uppercase">growth points</div></div>
      </div>
      {again > 0 && <p className="mt-4 text-sm"><Ua>«Not yet» — це нормально. Ці слова повернуться завтра.</Ua></p>}
      {next}
      {more && <div className="mx-auto mt-6 flex max-w-sm justify-center rounded-3xl border border-line p-4 text-left">{more}</div>}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn btn-dark">Back to Today</Link>
        <Link to="/play" className="btn btn-ghost">Play a game</Link>
        {onUndo && <button className="btn" onClick={onUndo}>↶ Undo last</button>}
      </div>
    </div>
  )
}

