import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import { WF_ITEMS, WF_GROUPS, type WfGroup, type WfItem } from '../../../content/wordFormation'
import { FAMILIES } from '../train/Builder'
import { GameShell, fmtTime } from './GameShell'
import { ComboBadge, Result, ScoreCounter, isTouch, useCombo, useScore, type Escaped } from './kit'

/* Suffix Shuffle: 4 roots on the left, 4 affixes on the right. Drag each affix onto its root
   (phone: tap the affix, then the root). Every root says what it must become: noun, adjective, verb, opposite.
   After each match the remaining tiles reshuffle. 5 boards on the clock, 10 points × combo + time bonus. */

const BOARDS = 5
const PER = 4
const GROUPS: WfGroup[] = ['noun', 'adj', 'neg', 'verb']
const MAKES: Record<string, string> = { noun: '→ noun', adj: '→ adjective', neg: '→ opposite', verb: '→ verb' }

/** The built word: the shortest accepted answer (negotiation, not negotiations). */
const built = (it: WfItem) => [...it.answers].sort((a, b) => a.length - b.length)[0]
const famKey = (it: WfItem) => (FAMILIES[it.group] ?? []).find((f) => f.includes(it.affix!))?.join('/') ?? it.affix!
const fits = (it: WfItem, affix: string) => affix === it.affix || (affix.endsWith('-') && it.answers.some((a) => a.toLowerCase().startsWith(affix.slice(0, -1))))

/** Every real word we know: a tile must not make one with another root on the board (care + -ful vs care + -less). */
const KNOWN = new Set(WF_ITEMS.flatMap((w) => w.answers.map((a) => a.toLowerCase())))
const glue = (base: string, affix: string) => (affix.endsWith('-') ? affix.slice(0, -1) + base.toLowerCase() : base.toLowerCase() + affix.slice(1))
const clash = (a: WfItem, b: WfItem) =>
  a.base.slice(0, 4).toLowerCase() === b.base.slice(0, 4).toLowerCase() // care / careless on one board — confusing
  || fits(a, b.affix!) || fits(b, a.affix!) || KNOWN.has(glue(a.base, b.affix!)) || KNOWN.has(glue(b.base, a.affix!))

/** Boards of 4 items whose affixes all come from different families, so each tile has one home. */
function makeBoards(open: WfGroup[]): WfItem[][] {
  const items = shuffle(WF_ITEMS.filter((w) => open.includes(w.group) && w.affix && famKey(w)))
  const boards: WfItem[][] = []
  const used = new Set<string>()
  for (let b = 0; b < BOARDS; b++) {
    const fams = new Set<string>()
    const board: WfItem[] = []
    for (const it of items) {
      if (board.length >= PER) break
      if (used.has(it.id) || fams.has(famKey(it))) continue
      // a tile must not also fit another root on the same board
      if (board.some((o) => clash(o, it))) continue
      board.push(it); fams.add(famKey(it)); used.add(it.id)
    }
    if (board.length === PER) boards.push(board)
  }
  return boards
}

export default function SuffixShuffle() {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const open = GROUPS.filter((g) => acc.isOpen(WF_GROUPS[g].week))
  const [seed, setSeed] = useState(0)
  const boards = useMemo(() => makeBoards(open.length ? open : ['noun']), [open.join(), seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!boards.length) return null
  return <Game key={seed} boards={boards} sid={profile!.id} onAgain={() => setSeed((s) => s + 1)} />
}

function Game({ boards, sid, onAgain }: { boards: WfItem[][]; sid: string; onAgain: () => void }) {
  const touch = isTouch()
  const [b, setB] = useState(0)
  const board = boards[b]
  const [tiles, setTiles] = useState(() => shuffle(board.map((it) => it.affix!)))
  const [done, setDone] = useState<Record<string, string>>({}) // item id → affix
  const [sel, setSel] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const [drag, setDrag] = useState<{ affix: string; x: number; y: number; moved: boolean } | null>(null)
  const [points, setPoints] = useState(0)
  const [missed, setMissed] = useState<WfItem[]>([])
  const [startedAt] = useState(() => new Date().toISOString())
  const [t0] = useState(Date.now())
  const [now, setNow] = useState(Date.now())
  const [finished, setFinished] = useState<null | { score: number; secs: number }>(null)
  const combo = useCombo()
  const shown = useScore()
  const origin = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => { if (finished) return; const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t) }, [finished])

  const drop = (affix: string, itemId: string) => {
    const it = board.find((x) => x.id === itemId)
    if (!it || done[itemId]) return
    if (fits(it, affix) && tiles.includes(affix)) {
      const pts = combo.hit(10)
      const total = points + pts
      setPoints(total)
      // the built word flies into the score
      shown.add(pts, document.querySelector(`[data-root="${itemId}"]`), `${built(it)} +${pts}`, 'border-2 border-dashed border-orange bg-bg text-fg')
      const nd = { ...done, [itemId]: affix }
      setDone(nd)
      const rest = tiles.filter((t) => t !== affix)
      setTiles(shuffle(rest)) // the remaining tiles shuffle
      setSel(null)
      if (Object.keys(nd).length === board.length) {
        if (b + 1 < boards.length) setTimeout(() => { setB(b + 1); setDone({}); setTiles(shuffle(boards[b + 1].map((x) => x.affix!))) }, 700)
        else {
          const secs = (Date.now() - t0) / 1000
          const score = total + Math.max(0, Math.round(150 - secs))
          setFinished({ score, secs })
          void saveGame(sid, 'shuffle', score, boards.length * PER * 30 + 150, secs)
        }
      }
    } else {
      combo.miss()
      setWrong(itemId); setTimeout(() => setWrong(null), 400)
      if (!missed.some((m) => m.id === it.id)) setMissed([...missed, it])
      setSel(null)
    }
  }

  // one pointer flow for mouse and touch: a short press = select, a drag = drop where released
  const onDown = (e: React.PointerEvent, affix: string) => {
    e.preventDefault()
    origin.current = { x: e.clientX, y: e.clientY }
    setDrag({ affix, x: e.clientX, y: e.clientY, moved: false })
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
      const o = origin.current!
      const moved = Math.hypot(ev.clientX - o.x, ev.clientY - o.y) > 8
      setDrag(null)
      if (!moved) { setSel((s) => (s === affix ? null : affix)); return }
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-root]') as HTMLElement | null
      if (el) drop(affix, el.dataset.root!)
    }
    const move = (ev: PointerEvent) => setDrag((d) => (d ? { ...d, x: ev.clientX, y: ev.clientY, moved: true } : d))
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
  }

  if (finished) {
    const escaped: Escaped[] = missed.map((m) => ({ key: m.id, en: built(m), note: `${m.base.toLowerCase()} + ${m.affix} · ${m.explain}` }))
    return (
      <GameShell title="Suffix Shuffle">
        <Result sid={sid} game="shuffle" startedAt={startedAt} score={finished.score} label="points" onAgain={onAgain} bestCombo={combo.best} escaped={escaped}
          lines={<p className="font-semibold">{fmtTime(finished.secs)} · {boards.length * PER} words built · {missed.length ? `${missed.length} tricky` : 'no mistakes ✓'}</p>} />
      </GameShell>
    )
  }

  return (
    <GameShell title="Suffix Shuffle" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><span className="text-muted">{fmtTime((now - t0) / 1000)}</span><ScoreCounter value={shown.value} k={shown.k} /></span>}>
      <div className="mt-2 flex items-center justify-between gap-2 text-sm">
        <p className="text-muted" lang="uk">{touch ? 'Тапни афікс, потім корінь.' : 'Перетягни афікс на корінь (або клікни афікс, потім корінь).'} Під коренем — чим слово має стати.</p>
        <span className="shrink-0 rounded-full bg-grey-200 px-2.5 py-0.5 text-xs font-black dark:bg-ink-800">Board {b + 1}/{boards.length}</span>
      </div>
      <div key={b} className="pop my-auto grid grid-cols-[1fr_auto] items-start gap-4 py-6 md:gap-10">
        <div className="flex flex-col gap-3">
          {board.map((it) => {
            const a = done[it.id]
            const hot = !a && (sel || (drag?.moved && drag.affix))
            return (
              <button key={it.id} data-root={it.id} onClick={() => sel && drop(sel, it.id)}
                className={`flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2 text-left transition-all ${a ? 'border-matcha bg-matcha text-ink' : wrong === it.id ? 'shake border-orange-700 bg-orange-100 text-ink' : hot ? 'border-dashed border-orange bg-card' : 'border-line bg-card'}`}>
                <span>
                  <span className="h-title block text-xl md:text-2xl">{a ? built(it) : it.base.toLowerCase()}</span>
                  {a && <span className="text-xs font-bold opacity-70">{it.base.toLowerCase()} + {a}</span>}
                </span>
                {!a && <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] font-bold text-muted">{MAKES[it.group]}</span>}
              </button>
            )
          })}
        </div>
        <div className="flex w-28 flex-col gap-3 md:w-36">
          {tiles.map((a) => (
            <div key={a} onPointerDown={(e) => onDown(e, a)}
              className={`grid min-h-16 cursor-grab touch-none select-none place-items-center rounded-2xl border-2 border-dashed text-2xl font-black transition-all active:cursor-grabbing ${sel === a ? 'scale-105 border-orange bg-orange text-ink' : 'border-orange bg-card text-fg hover:bg-orange/10'} ${drag?.moved && drag.affix === a ? 'opacity-30' : ''}`}>
              {a}
            </div>
          ))}
        </div>
      </div>
      {drag?.moved && (
        <div className="pointer-events-none fixed z-50 grid h-14 w-28 -translate-x-1/2 -translate-y-1/2 rotate-3 place-items-center rounded-2xl border-2 border-orange bg-orange text-2xl font-black text-ink shadow-2xl" style={{ left: drag.x, top: drag.y }}>
          {drag.affix}
        </div>
      )}
    </GameShell>
  )
}
