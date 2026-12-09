import { useEffect, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { SORTER_WORDS, POS_LABEL, type Pos } from '../../../content/wordFormation'
import { saveGame } from '../../../lib/repo'
import { Gate } from '../../../ui/Gate'
import { shuffle } from '../../../lib/words'
import { GameShell } from '../games/GameShell'
import { BigTimer, ComboBadge, Result, ScoreCounter, buzz, isTouch, requeue, useCombo, useScore, type Escaped } from '../games/kit'

/* Swipe Sort: a word card, swipe it towards its part of speech.
   ← noun · → adjective · ↑ verb · ↓ adverb. Laptop: arrow keys or drag with the mouse.
   60 seconds, 10 points × combo; a wrong card comes back a few cards later. */

const SECONDS = 60
const DIR: Record<'left' | 'right' | 'up' | 'down', Pos> = { left: 'noun', right: 'adj', up: 'verb', down: 'adv' }
type Dir = keyof typeof DIR
const KEY: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
const ARROW: Record<Dir, string> = { left: '←', right: '→', up: '↑', down: '↓' }
const FLY: Record<Dir, string> = { left: 'translate(-140%, 0) rotate(-18deg)', right: 'translate(140%, 0) rotate(18deg)', up: 'translate(0, -160%)', down: 'translate(0, 160%)' }

const ENDINGS = ['ation', 'tion', 'sion', 'ment', 'ness', 'ity', 'ance', 'ence', 'ive', 'ous', 'able', 'ible', 'ical', 'al', 'ful', 'less', 'ise', 'ize', 'ify', 'en', 'ly']
/** The ending that gives the part of speech away (for the explanation after a miss). */
function signal(word: string, pos: Pos): string {
  if (pos === 'verb' && /^en/.test(word) && !/en$/.test(word)) return 'en-'
  const e = ENDINGS.find((x) => word.endsWith(x))
  return e ? `-${e}` : ''
}

export default function Sorter() {
  return <Gate week={2}><SwipeSort /></Gate>
}

function SwipeSort() {
  const [seed, setSeed] = useState(0)
  return <Game key={seed} onAgain={() => setSeed((s) => s + 1)} />
}

function Game({ onAgain }: { onAgain: () => void }) {
  const { profile } = useSession()
  const sid = profile!.id
  const [deck, setDeck] = useState(() => shuffle(SORTER_WORDS))
  const [i, setI] = useState(0)
  const [started, setStarted] = useState(false)
  const [startedAt, setStartedAt] = useState('')
  const [left, setLeft] = useState(SECONDS)
  const [points, setPoints] = useState(0)
  const [right, setRight] = useState(0)
  const [misses, setMisses] = useState<Array<[string, Pos]>>([])
  const [drag, setDrag] = useState({ x: 0, y: 0, on: false })
  const [fly, setFly] = useState<{ dir: Dir; ok: boolean } | null>(null)
  const [hint, setHint] = useState(false)
  const combo = useCombo()
  const shown = useScore()
  const start0 = useRef<{ x: number; y: number } | null>(null)
  const saved = useRef(false)
  const touch = isTouch()

  const [word, pos] = deck[i % deck.length]

  useEffect(() => {
    if (!started || left <= 0) return
    const t = setTimeout(() => setLeft((l) => l - 1), 1000)
    return () => clearTimeout(t)
  }, [started, left])

  useEffect(() => {
    if (started && left <= 0 && !saved.current) { saved.current = true; void saveGame(sid, 'swipe', points, Math.max(points, (right + misses.length) * 30), SECONDS) }
  }, [started, left, sid, points, right, misses.length])

  const commit = (dir: Dir) => {
    if (fly || left <= 0 || !started) return
    const ok = DIR[dir] === pos
    setFly({ dir, ok })
    if (ok) {
      const pts = combo.hit(hint ? 5 : 10)
      setPoints((p) => p + pts); setRight((r) => r + 1)
      // the part-of-speech label it landed on flies into the score
      shown.add(pts, document.querySelector(`[data-edge="${dir}"]`), `${POS_LABEL[pos].en} +${pts}`, 'bg-matcha text-ink')
    }
    else {
      combo.miss()
      if (!misses.some(([w]) => w === word)) { setMisses((m) => [...m, [word, pos]]); setDeck((d) => requeue(d, i, [word, pos], 5)) }
    }
    setTimeout(() => { setFly(null); setHint(false); setDrag({ x: 0, y: 0, on: false }); setI((n) => n + 1) }, ok ? 220 : 1100)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!started) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); begin() } return }
      const d = KEY[e.key]
      if (d) { e.preventDefault(); commit(d) }
      if (e.key === 'h' || e.key === 'H') setHint(true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const begin = () => { setStartedAt(new Date().toISOString()); setStarted(true); buzz('ok') }

  const dirOf = (x: number, y: number): Dir | null => {
    if (Math.max(Math.abs(x), Math.abs(y)) < 70) return null
    return Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down')
  }
  const onDown = (e: React.PointerEvent) => { if (fly) return; (e.target as HTMLElement).setPointerCapture(e.pointerId); start0.current = { x: e.clientX, y: e.clientY }; setDrag({ x: 0, y: 0, on: true }) }
  const onMove = (e: React.PointerEvent) => { if (!start0.current) return; setDrag({ x: e.clientX - start0.current.x, y: e.clientY - start0.current.y, on: true }) }
  const onUp = () => {
    if (!start0.current) return
    start0.current = null
    const d = dirOf(drag.x, drag.y)
    if (d) commit(d); else setDrag({ x: 0, y: 0, on: false })
  }

  if (started && left <= 0) {
    const escaped: Escaped[] = misses.map(([w, p]) => ({ key: w, en: w, ua: POS_LABEL[p].ua, note: signal(w, p) ? `${POS_LABEL[p].en} — підказує ${signal(w, p)}` : `${POS_LABEL[p].en} — без суфікса, просто запам’ятай` }))
    return (
      <GameShell title="Swipe Sort">
        <Result sid={sid} game="swipe" startedAt={startedAt} score={points} label="points in 60 seconds" onAgain={onAgain} bestCombo={combo.best}
          lines={<p className="font-semibold">{right} sorted right · {misses.length} missed</p>} escaped={escaped} />
      </GameShell>
    )
  }

  if (!started) {
    return (
      <GameShell title="Swipe Sort">
        <div className="my-auto py-8 text-center">
          <div className="relative mx-auto grid h-64 w-full max-w-sm place-items-center">
            {(Object.keys(DIR) as Dir[]).map((d) => <EdgeLabel key={d} dir={d} />)}
            <div className="h-title rounded-3xl bg-fg px-5 py-3 text-xl text-bg shadow-lg">word</div>
          </div>
          <p className="mt-6 text-lg font-semibold">{touch ? 'Swipe each word to its part of speech.' : 'Sort each word with the arrow keys (or drag it).'}</p>
          <p className="text-sm text-muted" lang="uk">Частину мови видно із суфікса — саме це перевіряють у завданнях на словотвір. 60 секунд, серія підряд множить бали.</p>
          <button className="btn btn-primary mt-8 !min-h-14 !px-10 text-lg" onClick={begin}>Go</button>
        </div>
      </GameShell>
    )
  }

  const near = drag.on ? dirOf(drag.x * 1.4, drag.y * 1.4) : null
  const transform = fly ? (fly.ok ? FLY[fly.dir] : 'none') : `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 14}deg)`
  return (
    <GameShell title="Swipe Sort" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><ScoreCounter value={shown.value} k={shown.k} tone="matcha" /></span>}>
      {left <= 10 && <div key={left} className="panic-vignette pointer-events-none fixed inset-0 z-40" />}
      <div className="mt-2 flex justify-center"><BigTimer left={left} total={SECONDS} /></div>
      <div className="relative my-auto grid min-h-[60dvh] touch-none select-none place-items-center overflow-hidden py-6">
        {(Object.keys(DIR) as Dir[]).map((d) => <EdgeLabel key={d} dir={d} active={near === d || fly?.dir === d} hint={hint} wrong={fly && !fly.ok && DIR[d] === pos ? true : undefined} />)}
        <div key={i} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          className={`pop h-title max-w-[calc(100vw-9rem)] cursor-grab break-words rounded-3xl px-5 py-6 text-center shadow-xl active:cursor-grabbing md:max-w-md md:px-8 md:py-7 md:text-4xl ${word.length > 11 ? 'text-xl' : word.length > 8 ? 'text-2xl' : 'text-3xl'} ${fly && !fly.ok ? 'shake bg-orange-100 text-ink' : 'bg-fg text-bg'}`}
          style={{ transform, transition: drag.on && !fly ? 'none' : 'transform .22s ease-out' }}>
          {word}
          {fly && !fly.ok && <div className="mt-2 text-sm font-bold" lang="uk">{POS_LABEL[pos].ua}{signal(word, pos) && <> · <span className="text-accent">{signal(word, pos)}</span></>}</div>}
        </div>
      </div>
      <div className="safe-bottom flex items-center justify-center gap-3 pb-2">
        <button onClick={() => setHint(true)} disabled={hint || !!fly} className="rounded-full border border-line px-4 py-1.5 text-sm font-bold disabled:opacity-40">💡 Hint <span className="kbd ml-1 hidden md:inline">H</span></button>
        <span className="text-xs text-muted" lang="uk">підказка — половина балів</span>
      </div>
    </GameShell>
  )
}

/* On a phone the side labels stand vertically along the edges (the arrow stays upright), so the word card never covers them. */
const POS_CLS: Record<Dir, string> = {
  left: 'left-0 top-1/2 -translate-y-1/2 items-center max-md:flex-row md:flex-col md:items-start md:text-left',
  right: 'right-0 top-1/2 -translate-y-1/2 items-center max-md:flex-row-reverse md:flex-col md:items-end md:text-right',
  up: 'top-0 left-1/2 -translate-x-1/2 flex-col items-center text-center',
  down: 'bottom-0 left-1/2 -translate-x-1/2 flex-col items-center text-center',
}
const SIDE_TEXT: Partial<Record<Dir, string>> = { left: 'max-md:[writing-mode:vertical-rl] max-md:rotate-180', right: 'max-md:[writing-mode:vertical-rl]' }

function EdgeLabel({ dir, active, hint, wrong }: { dir: Dir; active?: boolean | null; hint?: boolean; wrong?: boolean }) {
  const p = DIR[dir]
  const side = dir === 'left' || dir === 'right'
  const arrow = <span className={`text-sm font-black md:text-base ${side ? 'max-md:text-lg' : ''}`}>{ARROW[dir]}</span>
  return (
    <div data-edge={dir} className={`pointer-events-none absolute z-10 flex gap-1 rounded-2xl px-2 py-2 transition-all md:px-3 ${POS_CLS[dir]} ${wrong ? 'bg-matcha text-ink' : active ? 'scale-110 bg-orange text-ink' : 'text-muted'}`}>
      {side && <span className="md:hidden">{arrow}</span>}
      <span className={`flex flex-col items-center gap-0.5 md:items-inherit ${SIDE_TEXT[dir] ?? ''}`}>
        <span className="text-sm font-black md:text-base">
          <span className={side ? 'hidden md:inline' : ''}>{dir === 'left' || dir === 'up' ? `${ARROW[dir]} ` : ''}</span>
          {POS_LABEL[p].en}
          <span className={side ? 'hidden md:inline' : ''}>{dir === 'right' || dir === 'down' ? ` ${ARROW[dir]}` : ''}</span>
        </span>
        <span className="text-[11px]" lang="uk">{POS_LABEL[p].ua}</span>
        {hint && <span className="pop mt-0.5 rounded-full bg-matcha-100 px-2 text-[10px] font-bold text-ink">{POS_LABEL[p].hint}</span>}
      </span>
    </div>
  )
}
