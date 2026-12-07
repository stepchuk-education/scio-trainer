import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { SORTER_WORDS, POS_LABEL, type Pos } from '../../../content/wordFormation'
import { saveGame } from '../../../lib/repo'
import { useBack } from '../../../ui/Back'
import { Gate } from '../../../ui/Gate'
import { shuffle } from '../../../lib/words'

const N = 16
const BINS: Pos[] = ['noun', 'adj', 'verb', 'adv']

/** Tap a word, then the part of speech its suffix signals. */
/** Opens in week 2 (when a second suffix family starts): in week 1 there is too little to sort. */
export default function Sorter() {
  return <Gate week={2}><SorterInner /></Gate>
}

function SorterInner() {
  const { profile } = useSession()
  const nav = useNavigate()
  const back = useBack('/play')
  const [seed, setSeed] = useState(0)
  const words = useMemo(() => shuffle(SORTER_WORDS).slice(0, N), [seed])
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [flash, setFlash] = useState<{ bin: Pos; ok: boolean } | null>(null)
  const [misses, setMisses] = useState<Array<[string, Pos]>>([])
  // suffixes stay hidden until she asks: first try to recognise the part of speech herself
  const [hint, setHint] = useState(false)
  const [hints, setHints] = useState(0)
  const [t0] = useState(Date.now())

  const drop = (bin: Pos) => {
    if (flash || i >= words.length) return
    const [, pos] = words[i]
    const ok = bin === pos
    setFlash({ bin, ok })
    if (ok) setScore((s) => s + 1); else setMisses((m) => [...m, words[i]])
    setTimeout(() => {
      setFlash(null)
      setHint(false)
      if (i + 1 >= words.length) void saveGame(profile!.id, 'sorter', score + (ok ? 1 : 0), words.length, (Date.now() - t0) / 1000)
      setI(i + 1)
    }, ok ? 300 : 900)
  }

  const showHint = () => { if (!hint && !flash) { setHint(true); setHints((n) => n + 1) } }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') { showHint(); return }
      const k = '1234'.indexOf(e.key); if (k >= 0) drop(BINS[k])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (i >= words.length) {
    return (
      <div className="pop mx-auto max-w-xl py-10 text-center">
        <div className="eyebrow">Сортер суфіксів</div>
        <div className="h-display mt-4 text-8xl">{score}/{words.length}</div>
        {score === words.length && <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-matcha p-4 text-lg font-bold text-ink">Every word in the right box ✓</div>}
        <div className="mt-3 text-sm font-semibold text-muted">{hints === 0 ? 'No hints used — all by yourself 💪' : `Hints used: ${hints}`}</div>
        {misses.length > 0 && (
          <ul className="mx-auto mt-6 max-w-sm space-y-1 rounded-3xl border border-line p-4 text-left text-sm">
            {misses.map(([w, p]) => <li key={w}><b>{w}</b> — {POS_LABEL[p].en.toLowerCase()} <span className="text-muted" lang="uk">({POS_LABEL[p].ua})</span></li>)}
          </ul>
        )}
        <div className="mt-8 flex justify-center gap-3">
          <button className="btn btn-primary" onClick={() => { setSeed((s) => s + 1); setI(0); setScore(0); setMisses([]); setHints(0); setHint(false) }}>Again</button>
          <Link to="/play" className="btn btn-ghost">More games</Link>
        </div>
      </div>
    )
  }

  const [word, pos] = words[i]
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-xl flex-col">
      <div className="flex items-center gap-3">
        <button onClick={back} className="grid h-10 w-10 place-items-center rounded-full border border-line text-lg" aria-label="Close">✕</button>
        <div className="h-title flex-1 text-xl">Сортер суфіксів</div>
        <span className="text-sm font-bold">{i + 1}/{words.length} · {score} ✓</span>
      </div>
      <p className="mt-2 text-sm text-muted" lang="uk">Яка це частина мови? Спробуй визначити за закінченням сама. Не впевнена — натисни Hint.</p>
      <div className="my-auto py-10 text-center">
        <div key={i} className="pop h-title inline-block rounded-3xl border border-line bg-card px-8 py-6 text-4xl md:text-5xl">{word}</div>
        {flash && !flash.ok && <div className="pop mt-4 font-bold">→ {POS_LABEL[pos].en} <span className="text-muted" lang="uk">({POS_LABEL[pos].ua})</span></div>}
        {!flash && (
          <div className="mt-5">
            <button onClick={showHint} disabled={hint} className="rounded-full border border-line px-4 py-1.5 text-sm font-bold disabled:opacity-40">💡 Hint <span className="kbd ml-1 hidden md:inline">H</span></button>
          </div>
        )}
      </div>
      <div className="safe-bottom grid grid-cols-2 gap-3">
        {BINS.map((b, k) => (
          <button key={b} onClick={() => drop(b)}
            className={`flex min-h-24 flex-col items-center justify-center rounded-3xl border-2 p-3 transition-colors ${flash?.bin === b ? (flash.ok ? 'border-matcha bg-matcha text-ink' : 'shake border-orange-700 bg-orange-100 text-ink') : 'border-line bg-card hover:border-fg'}`}>
            <span className="h-title text-xl">{POS_LABEL[b].en} <span className="kbd ml-1 hidden md:inline">{k + 1}</span></span>
            <span className="text-xs text-muted" lang="uk">{POS_LABEL[b].ua}</span>
            {hint && <span className="pop mt-1 rounded-full bg-matcha-100 px-2 py-0.5 text-xs font-bold text-ink">{POS_LABEL[b].hint}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
