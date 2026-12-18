import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Ua } from '../../ui/kit'
import { useSession } from '../../app/session'
import { useAccess, useGames, useToday } from '../../lib/hooks'
import { WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { FAMILIES } from './train/Builder'
import { opensOn } from '../../lib/access'
import { fmtEn } from '../../lib/dates'

/* Play: the game cards drift slowly around the page; hovering stops a card, a click opens the game.
   “Shake it” (button, or shaking the phone) scatters them and picks a random game. */

type Tone = 'orange' | 'ink' | 'matcha' | 'grey' | 'card' | 'dashed' | 'radio' | 'snow'
interface Game { id: string; to: string; title: string; ua: string; meta: string; tone: Tone; locked?: string; how?: string; sticker?: string; ribbon?: string }
interface Body { x: number; y: number; vx: number; vy: number; r: number; vr: number }

const TONE: Record<Tone, string> = {
  orange: 'bg-orange text-ink', ink: 'bg-fg text-bg', matcha: 'bg-matcha text-ink', grey: 'bg-[#a8a8a4] text-ink', card: 'bg-card text-fg border border-line', dashed: 'bg-bg text-fg border-2 border-dashed border-orange', radio: 'bg-ink text-matcha border border-matcha', snow: 'bg-[#1e2b38] text-white',
}
/** Fresh games, each with its own hello (shown until the first play). */
const NEW_GAMES: Record<string, string> = { snow: 'new!', radio: 'just landed', shuffle: 'fresh ✦', swipe: 'try me' }
const SPEED = 0.35 // px per frame at rest — slow drift

export default function Play() {
  const { profile } = useSession()
  const games = useGames(profile!.id)
  const today = useToday()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const best = (g: string) => Math.max(0, ...games.filter((x) => x.game === g).map((x) => x.score))
  const OLD: Record<string, string> = { match: 'rush', speed: 'panic', type: 'spell', sorter: 'swipe' }
  const idOf = (g: string) => OLD[g] ?? g
  const plays = (g: string) => games.filter((x) => idOf(x.game) === g).length
  const ratio = (g: string) => Math.max(0, ...games.filter((x) => idOf(x.game) === g && x.total > 0).map((x) => x.score / x.total))
  const playedToday = games.filter((g) => g.day === today).length
  const group = (Object.keys(WF_GROUPS) as WfGroup[]).filter((g) => FAMILIES[g] && acc.isOpen(WF_GROUPS[g].week)).sort((a, b) => WF_GROUPS[b].week - WF_GROUPS[a].week)[0] ?? 'noun'
  const sorterOpen = acc.isOpen(2)

  const m = new Date().getMonth()
  const winter = m === 11 || m <= 1
  const pb = (g: string, fresh: string) => (best(g) ? `PB ${best(g)}` : fresh)
  const list: Game[] = [
    { id: 'rush', to: '/play/match', title: 'Match Rush', ua: 'пари слово–переклад на час', meta: pb('rush', '6 пар × 3 раунди'), tone: 'orange' },
    { id: 'snow', to: '/play/snow', title: 'Word Snow', ua: 'лови правильний переклад, поки не розтанув', meta: pb('snow', '2 хв · 3 життя'), tone: 'snow', ribbon: winter ? 'seasonal special' : undefined },
    { id: 'panic', to: '/play/speed', title: '60-Second Panic', ua: '60 секунд — скільки встигнеш', meta: pb('panic', '60 секунд'), tone: 'ink' },
    { id: 'swipe', to: '/train/sorter', title: 'Swipe Sort', ua: 'свайпни слово до його частини мови', meta: pb('swipe', '60 секунд'), tone: 'grey', how: 'swipe it 👆', locked: sorterOpen ? undefined : fmtEn(opensOn(2, acc.attempt2) ?? '') },
    { id: 'radio', to: '/play/radio', title: 'Radio Static', ua: 'одне слово в реченні заглушене шумом — почуй, яке', meta: pb('radio', '6 речень'), tone: 'radio', how: 'headphones on 🎧' },
    { id: 'spell', to: '/play/type', title: 'Spell Check', ua: 'впиши англійське слово за перекладом — як у 53–60', meta: pb('spell', '6 слів'), tone: 'matcha' },
    { id: 'shuffle', to: '/play/shuffle', title: 'Suffix Shuffle', ua: 'перетягни суфікс на корінь', meta: pb('shuffle', '5 дошок'), tone: 'dashed', how: 'drag & drop 🖱' },
    { id: 'builder', to: `/train/builder?group=${group}`, title: 'Word builder', ua: `корінь + суфікс: збери слово · ${WF_GROUPS[group].ua.toLowerCase()}`, meta: best('builder') ? `PB ${best('builder')}` : '8 слів', tone: 'card' },
  ]
  // one sticker per card, and they differ: your fave, where you shine, the game you keep skipping, new ones
  const open = list.filter((g) => !g.locked)
  const totalPlays = open.reduce((n, g) => n + plays(g.id), 0)
  const fave = [...open].sort((a, b) => plays(b.id) - plays(a.id))[0]
  if (fave && plays(fave.id) >= 3 && open.filter((g) => plays(g.id) === plays(fave.id)).length === 1) fave.sticker = 'your fave ♥'
  const shine = open.filter((g) => !g.sticker && plays(g.id) > 0 && ratio(g.id) >= 0.6).sort((a, b) => ratio(b.id) - ratio(a.id))[0]
  if (shine) shine.sticker = 'you shine here ✦'
  const skipped = totalPlays >= 6 ? open.find((g) => !g.sticker && plays(g.id) === 0) : undefined
  if (skipped) skipped.sticker = 'miss me? 👀'
  for (const g of open) if (!g.sticker && plays(g.id) === 0 && NEW_GAMES[g.id]) g.sticker = NEW_GAMES[g.id]
  const playable = open

  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
  const top = (
    <div>
      <div className="eyebrow mb-1">1–2 minutes a game · 15 min a day = 6–8 different games</div>
      <h1 className="h-display text-5xl md:text-7xl">Play<span className="text-orange">.</span></h1>
      <p className="mt-1 text-sm text-muted" lang="uk">{touch ? 'Тапни картку — або потруси телефон, і гра обере себе сама.' : 'Наведи на картку — вона зупиниться. Клік — і граєш.'}</p>
      {playedToday > 0 && <span className="hand mt-1 inline-block -rotate-2 text-2xl text-accent">{playedToday} {playedToday === 1 ? 'game' : 'games'} today ✓</span>}
    </div>
  )
  return (
    <div>
      {reduced ? <>{top}<Grid list={list} /></> : <Field list={list} playable={playable} top={top} touch={touch} />}
      <p className="mt-4 text-xs text-muted"><Ua>Слова для ігор — з наборів, які вже відкриті. Word builder бере тему словотвору, що відкрилась найпізніше.</Ua></p>
    </div>
  )
}

function Card({ g, lifted }: { g: Game; lifted?: boolean }) {
  return (
    <div className={`relative w-[min(17rem,40vw)] select-none rounded-3xl p-3.5 sm:p-4 shadow-sm transition-[box-shadow,transform] duration-200 md:p-5 ${g.ribbon ? 'pb-8 sm:pb-9 md:pb-10' : ''} ${TONE[g.tone]} ${lifted ? 'scale-[1.04] shadow-2xl' : ''}`}>
      {g.tone === 'snow' && <CardSnow />}
      <div className={`relative ${g.locked ? 'opacity-50 blur-[2px]' : ''}`}>
        <div className="h-title text-lg leading-tight md:text-2xl">{g.title}</div>
        <div className="mt-1 hidden text-xs opacity-75 sm:block md:text-sm" lang="uk">{g.ua}</div>
        <div className="mt-2 flex flex-wrap items-baseline sm:mt-3 justify-between gap-x-2 text-xs font-black md:text-sm">{g.meta}{g.how && <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">{g.how}</span>}</div>
      </div>
      {g.sticker && !g.locked && <span className="hand absolute -right-2 -top-3 rotate-6 whitespace-nowrap rounded-full bg-bg px-2 text-lg leading-tight text-accent shadow">{g.sticker}</span>}
      {g.ribbon && <span className="absolute bottom-0 right-0 rounded-br-3xl rounded-tl-2xl bg-white/90 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-[#1e2b38] md:text-[10px]">❄ {g.ribbon}</span>}
      {g.locked && <div className="absolute inset-0 grid place-items-center"><span className="rounded-2xl bg-fg px-3 py-1.5 text-center text-xs font-bold text-bg">🔒 opens {g.locked}</span></div>}
    </div>
  )
}

/** Soft, out-of-focus snow behind the Word Snow card. */
function CardSnow() {
  const flakes = [
    { l: 8, t: 12, s: 22, b: 2, d: 0 }, { l: 72, t: 8, s: 34, b: 3, d: 1.2 }, { l: 46, t: 58, s: 18, b: 1, d: 0.6 },
    { l: 84, t: 52, s: 26, b: 2.5, d: 2 }, { l: 22, t: 70, s: 14, b: 0.5, d: 1.6 }, { l: 60, t: 28, s: 12, b: 0, d: 0.3 },
  ]
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(255,255,255,.18),transparent_55%)]" />
      {flakes.map((f, k) => (
        <span key={k} className="card-flake absolute text-white/50" style={{ left: `${f.l}%`, top: `${f.t}%`, fontSize: f.s, filter: `blur(${f.b}px)`, animationDelay: `${f.d}s` }}>❄</span>
      ))}
      {Array.from({ length: 18 }, (_, k) => (
        <span key={`d${k}`} className="card-flake absolute rounded-full bg-white/60" style={{ left: `${(k * 37) % 100}%`, top: `${(k * 53) % 100}%`, width: 2 + (k % 3), height: 2 + (k % 3), filter: `blur(${k % 2}px)`, animationDelay: `${(k % 5) * 0.5}s` }} />
      ))}
    </div>
  )
}

/** Plain grid for people who switched animations off. */
function Grid({ list }: { list: Game[] }) {
  return <div className="mt-4 flex flex-wrap gap-4">{list.map((g) => g.locked ? <div key={g.id}><Card g={g} /></div> : <Link key={g.id} to={g.to}><Card g={g} /></Link>)}</div>
}

function Field({ list, playable, top, touch }: { list: Game[]; playable: Game[]; top: React.ReactNode; touch: boolean }) {
  const nav = useNavigate()
  const box = useRef<HTMLDivElement>(null)
  const els = useRef<Record<string, HTMLDivElement | null>>({})
  const bodies = useRef<Record<string, Body>>({})
  const paused = useRef<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [pick, setPick] = useState<Game | null>(null)
  const [shaking, setShaking] = useState(false)

  // start positions spread over the field, random slow directions
  useEffect(() => {
    const b = box.current; if (!b) return
    const W = b.clientWidth, H = b.clientHeight
    list.forEach((g, i) => {
      if (bodies.current[g.id]) return
      const a = Math.random() * Math.PI * 2
      const cols = W > 700 ? 3 : 2, cw = W / cols, rh = H / Math.ceil(list.length / cols)
      bodies.current[g.id] = { x: (i % cols) * cw + 8, y: Math.floor(i / cols) * rh + 8, vx: Math.cos(a) * SPEED, vy: Math.sin(a) * SPEED, r: (Math.random() - 0.5) * 8, vr: (Math.random() - 0.5) * 0.05 }
    })
  }, [list])

  useEffect(() => {
    let raf = 0
    const step = () => {
      const b = box.current
      if (b) {
        const W = b.clientWidth, H = b.clientHeight
        for (const g of list) {
          const el = els.current[g.id], p = bodies.current[g.id]
          if (!el || !p) continue
          const w = el.offsetWidth, h = el.offsetHeight
          if (paused.current !== g.id) {
            p.x += p.vx; p.y += p.vy; p.r += p.vr
            if (p.x < 0) { p.x = 0; p.vx = Math.abs(p.vx) } else if (p.x > W - w) { p.x = W - w; p.vx = -Math.abs(p.vx) }
            if (p.y < 0) { p.y = 0; p.vy = Math.abs(p.vy) } else if (p.y > H - h) { p.y = H - h; p.vy = -Math.abs(p.vy) }
            // after a shake the cards slow back down to the gentle drift
            const v = Math.hypot(p.vx, p.vy)
            if (v > SPEED * 1.05) { p.vx *= 0.97; p.vy *= 0.97 }
            if (Math.abs(p.r) > 10) p.vr = -p.vr
          }
        }
        // cards bump into each other instead of piling up: push apart and swap the velocity along the shorter overlap
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const A = bodies.current[list[i].id], B = bodies.current[list[j].id], ea = els.current[list[i].id], eb = els.current[list[j].id]
          if (!A || !B || !ea || !eb) continue
          const ox = Math.min(A.x + ea.offsetWidth, B.x + eb.offsetWidth) - Math.max(A.x, B.x)
          const oy = Math.min(A.y + ea.offsetHeight, B.y + eb.offsetHeight) - Math.max(A.y, B.y)
          if (ox <= 0 || oy <= 0) continue
          const fa = paused.current === list[i].id, fb = paused.current === list[j].id
          if (ox < oy) {
            const d = A.x < B.x ? -1 : 1
            if (!fa) A.x += d * ox / (fb ? 1 : 2); if (!fb) B.x -= d * ox / (fa ? 1 : 2)
            if (!fa && !fb) { const t = A.vx; A.vx = B.vx; B.vx = t } else if (fa) B.vx = -B.vx; else A.vx = -A.vx
          } else {
            const d = A.y < B.y ? -1 : 1
            if (!fa) A.y += d * oy / (fb ? 1 : 2); if (!fb) B.y -= d * oy / (fa ? 1 : 2)
            if (!fa && !fb) { const t = A.vy; A.vy = B.vy; B.vy = t } else if (fa) B.vy = -B.vy; else A.vy = -A.vy
          }
        }
        for (const g of list) {
          const el = els.current[g.id], p = bodies.current[g.id]
          if (el && p) el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${paused.current === g.id ? 0 : p.r}deg)`
        }
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [list])

  const shake = useCallback(() => {
    if (shaking || !playable.length) return
    setPick(null); setShaking(true); paused.current = null
    for (const p of Object.values(bodies.current)) { const a = Math.random() * Math.PI * 2, s = 14 + Math.random() * 10; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s; p.vr = (Math.random() - 0.5) * 1.2 }
    if (navigator.vibrate) navigator.vibrate(60)
    setTimeout(() => { setPick(playable[Math.floor(Math.random() * playable.length)]); setShaking(false) }, 1100)
  }, [shaking, playable])

  // Shaking the phone. Android: works straight away. iPhone: asks for permission once (on the first tap
  // of the button); after that the listener is simply on whenever this page is open.
  const shakeRef = useRef(shake)
  useEffect(() => { shakeRef.current = shake }, [shake])
  useEffect(() => {
    // a shake = two strong jolts within a second. Uses acceleration without gravity when the phone gives it,
    // otherwise the total minus gravity (9.8). One sample alone is not enough: a jolt is a peak above 13 m/s².
    let peaks: number[] = []
    let last = 0
    let armed = true
    const on = (e: DeviceMotionEvent) => {
      const a = e.acceleration && e.acceleration.x != null ? e.acceleration : null
      const g = e.accelerationIncludingGravity
      let m: number
      if (a) m = Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0)
      else if (g && g.x != null) m = Math.abs(Math.hypot(g.x ?? 0, g.y ?? 0, g.z ?? 0) - 9.81)
      else return
      const now = Date.now()
      if (m > 13 && armed) { armed = false; peaks = [...peaks.filter((t) => now - t < 1000), now] }
      if (m < 6) armed = true // the next jolt counts only after the phone swung back
      if (peaks.length >= 2 && now - last > 2500) { last = now; peaks = []; shakeRef.current() }
    }
    window.addEventListener('devicemotion', on)
    return () => window.removeEventListener('devicemotion', on)
  }, [])
  const [motionMsg, setMotionMsg] = useState('')
  useEffect(() => { if (!motionMsg) return; const t = setTimeout(() => setMotionMsg(''), 6000); return () => clearTimeout(t) }, [motionMsg])
  const [askMotion, setAskMotion] = useState(() => {
    const DM = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent
    return !!DM?.requestPermission && localStorage.getItem('scio.motionOk') !== '1'
  })
  const onShakeButton = async () => {
    if (askMotion) {
      const DM = (window as unknown as { DeviceMotionEvent?: { requestPermission?: () => Promise<string> } }).DeviceMotionEvent
      let ok = false
      try { ok = (await DM!.requestPermission!()) === 'granted' } catch { /* no permission: the button still works */ }
      if (ok) localStorage.setItem('scio.motionOk', '1')
      setMotionMsg(ok ? 'Shake is on ✓ Наступного разу просто потруси телефон.' : 'Струшування вимкнене. Увімкни: Налаштування iPhone → Safari → «Рух і орієнтація», і перезапусти SCIO.')
      setAskMotion(false)
    }
    shake()
  }

  return (
    <>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
        {top}
        <button onClick={() => void onShakeButton()} disabled={shaking}
          className="shake-cta flex items-center gap-2 rounded-full bg-orange px-5 py-3 text-base font-black text-ink shadow-lg transition-transform hover:scale-105 disabled:opacity-60">
          <span className="text-xl">📳</span>
          <span className="text-left leading-tight">Can’t decide? Shake it<span className="block text-[11px] font-bold opacity-70" lang="uk">{touch ? 'тапни або потруси телефон' : 'гра обере себе сама'}</span></span>
        </button>
      </div>
      {motionMsg && <div className="pop mb-2 rounded-2xl bg-fg px-4 py-2 text-sm font-bold text-bg" lang="uk">{motionMsg}</div>}
      <div ref={box} className="relative mt-3 h-[66dvh] min-h-[26rem] overflow-hidden rounded-3xl border border-dashed border-line md:h-[60vh]">
        {list.map((g) => (
          <div key={g.id} ref={(el) => { els.current[g.id] = el }} className="absolute left-0 top-0 will-change-transform"
            onMouseEnter={() => { paused.current = g.id; setHover(g.id) }} onMouseLeave={() => { paused.current = null; setHover(null) }}>
            {g.locked ? <Card g={g} /> : <button onClick={() => nav(g.to)} className="block text-left" aria-label={`Play ${g.title}`}><Card g={g} lifted={hover === g.id} /></button>}
          </div>
        ))}
        {pick && (
          <div className="pop absolute inset-0 z-10 grid place-items-center bg-bg/60 backdrop-blur-sm" onClick={() => setPick(null)}>
            <div className="flex flex-col items-center gap-4 text-center" onClick={(e) => e.stopPropagation()}>
              <div className="hand -rotate-2 text-3xl text-accent">your game:</div>
              <div className="scale-125"><Card g={pick} lifted /></div>
              <div className="mt-4 flex gap-2">
                <button className="btn btn-primary" onClick={() => nav(pick.to)}>Play →</button>
                <button className="btn btn-ghost" onClick={() => void onShakeButton()}>Shake again</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
