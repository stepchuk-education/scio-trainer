import { useEffect, useMemo, useRef, useState } from 'react'
import { useSession } from '../../../app/session'
import { useAccess } from '../../../lib/hooks'
import { saveGame } from '../../../lib/repo'
import { shuffle } from '../../../lib/words'
import { canSpeak, pickVoice, wordVoice } from '../../../lib/speech'
import TIMINGS from '../../../content/radioTimings.json'
import { WF_ITEMS, type WfItem } from '../../../content/wordFormation'
import { GameShell } from './GameShell'
import { ComboBadge, Result, ScoreCounter, requeue, useCombo, useScore, type Escaped } from './kit'

/* Radio Static: a sentence plays, one word in it is drowned out by radio static.
   Catch the missing word from 4 options — the others are the same kind of word, so only the meaning
   of the whole sentence tells you which one fits. The text stays hidden until you answer.
   10 broadcasts; the voice gets a little faster as you go. Early catch (before the sentence ends) +5. */

const N = 6 // short: ≈ 1.5 min
const RATES = [0.88, 0.96, 1.04] // by level (device voice)
const PLAY_RATES = [1, 1.07, 1.14] // by level (recorded broadcasts)

interface Turn { item: WfItem; answer: string; before: string; after: string; options: string[] }

const answerOf = (it: WfItem) => it.answers[0]

function makeTurns(open: WfItem[]): Turn[] {
  const usable = open.filter((it) => it.sentence.split('___').length === 2)
  return shuffle(usable).slice(0, N).map((item) => {
    const answer = answerOf(item)
    const same = usable.filter((o) => o.id !== item.id && o.group === item.group && answerOf(o) !== answer && o.base !== item.base)
    const other = usable.filter((o) => o.id !== item.id && o.group !== item.group && answerOf(o) !== answer)
    const picks = [...new Set([...shuffle(same), ...shuffle(other)].map(answerOf))].slice(0, 3)
    const [before, after] = item.sentence.split('___')
    return { item, answer, before: before.trim(), after: after.trim(), options: shuffle([answer, ...picks]) }
  })
}

/* ---------- audio: voice + static ---------- */

let actx: AudioContext | null = null
function audio() {
  actx ??= new AudioContext()
  if (actx.state === 'suspended') void actx.resume()
  return actx
}

/** ~0.9 s of radio static: band-passed noise with a little crackle (only for the device-voice fallback).
    Always resolves: on iPhone the speech can take the audio over and Web Audio never says “ended”. */
function staticNoise(secs = 0.9): Promise<void> {
  return new Promise((resolve) => {
    let over = false
    const done = () => { if (!over) { over = true; resolve() } }
    setTimeout(done, secs * 1000 + 150)
    try {
      const c = audio()
      const len = Math.floor(c.sampleRate * secs)
      const buf = c.createBuffer(1, len, c.sampleRate)
      const d = buf.getChannelData(0)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.002 ? 1 : 0.5)
      const src = c.createBufferSource(); src.buffer = buf
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.6
      const g = c.createGain()
      g.gain.setValueAtTime(0.0001, c.currentTime)
      g.gain.exponentialRampToValueAtTime(0.22, c.currentTime + 0.05)
      g.gain.setValueAtTime(0.22, c.currentTime + secs - 0.08)
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + secs)
      src.connect(bp).connect(g).connect(c.destination)
      src.onended = done
      src.start()
    } catch { /* the timer above finishes it */ }
  })
}

/* ---------- recorded broadcasts ----------
   Every sentence is recorded (scripts/generate_radio_audio.py) as ONE file with the static already inside,
   so the whole sentence always plays to the end, the static is always heard (also with the iPhone silent switch),
   and the voice is the one chosen in Settings. TIMINGS says when the static starts and ends. */

const player: HTMLAudioElement | null = typeof Audio !== 'undefined' ? new Audio() : null
if (player) { player.preload = 'auto'; (player as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true }
const T = TIMINGS as unknown as Record<string, Record<string, [number, number]>>

function recorded(id: string): { src: string; gap: [number, number] } | null {
  const v = wordVoice()
  const gap = T[v]?.[id]
  return gap ? { src: `/audio/radio/${v}/${id}.mp3`, gap } : null
}

/** Play a recorded broadcast; onAir follows the file. Resolves at the end (or false if it could not play). */
function playRecorded(rec: { src: string; gap: [number, number] }, rate: number, onAir: (x: 'voice' | 'static') => void, alive: () => boolean): Promise<boolean> {
  return new Promise((resolve) => {
    const p = player!
    let settled = false
    const finish = (ok: boolean) => { if (settled) return; settled = true; p.ontimeupdate = null; p.onended = null; p.onerror = null; clearInterval(iv); resolve(ok) }
    // timeupdate fires only ~4×/s: a small interval keeps the dial in step with the static
    const iv = setInterval(() => { if (!alive()) { finish(true); return } const t = p.currentTime; onAir(t >= rec.gap[0] && t < rec.gap[1] ? 'static' : 'voice') }, 80)
    p.onended = () => finish(true)
    p.onerror = () => finish(false)
    if (!p.src.endsWith(rec.src)) p.src = rec.src
    p.currentTime = 0
    p.playbackRate = rate
    onAir('voice')
    p.play().catch(() => finish(false))
  })
}

/** Load a recording before it is needed (it stays in the app's cache): true when it is really there. */
async function preload(src: string): Promise<boolean> {
  try { const r = await fetch(src); if (!r.ok) return false; await r.blob(); return true } catch { return false }
}

function stopRecorded() { try { player?.pause() } catch { /* nothing to stop */ } }

function say(text: string, rate: number): Promise<void> {
  return new Promise((done) => {
    if (!text) { done(); return }
    const u = new SpeechSynthesisUtterance(text)
    const v = pickVoice(); if (v) u.voice = v
    u.lang = v?.lang ?? 'en-GB'; u.rate = rate
    // onend is not always fired (some mobile browsers): fall back on a generous estimate
    const guard = setTimeout(done, 1500 + (text.split(' ').length * 520) / rate)
    u.onend = () => { clearTimeout(guard); done() }
    u.onerror = () => { clearTimeout(guard); done() }
    window.speechSynthesis.speak(u)
  })
}

/* ---------- game ---------- */

export default function RadioStatic() {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const open = WF_ITEMS.filter((it) => acc.isOpen(it.week))
  const [seed, setSeed] = useState(0)
  const turns = useMemo(() => makeTurns(open), [open.length, seed]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!canSpeak() && !player) return <GameShell title="Radio Static"><p className="my-auto text-center text-muted" lang="uk">На цьому пристрої немає англійського голосу. Спробуй в іншому браузері або на телефоні.</p></GameShell>
  if (turns.length < 4) return null
  return <Radio key={seed} initial={turns} sid={profile!.id} onAgain={() => setSeed((s) => s + 1)} />
}

type Phase = 'intro' | 'playing' | 'waiting' | 'answered' | 'over'

function Radio({ initial, sid, onAgain }: { initial: Turn[]; sid: string; onAgain: () => void }) {
  const [turns, setTurns] = useState(initial)
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<Phase>('intro')
  const [onAir, setOnAir] = useState<'voice' | 'static' | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [early, setEarly] = useState(false)
  const [replays, setReplays] = useState(0)
  const [points, setPoints] = useState(0)
  const [gain, setGain] = useState(0)
  const [right, setRight] = useState(0)
  const [missed, setMissed] = useState<Turn[]>([])
  const [startedAt, setStartedAt] = useState('')
  // all broadcasts are loaded at the start; a sound that cannot load says so (no silent game on a bad connection / VPN)
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const [soundError, setSoundError] = useState(false)
  const loadAll = (ts: Turn[]) => { for (const x of ts) { const r = recorded(x.item.id); if (r) void preload(r.src).then((ok) => setLoaded((m) => ({ ...m, [x.item.id]: ok }))) } }
  useEffect(() => { loadAll(initial) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const total = initial.filter((x) => recorded(x.item.id)).length
  const ready = initial.filter((x) => loaded[x.item.id]).length
  const failed = initial.filter((x) => loaded[x.item.id] === false).length
  const combo = useCombo()
  const shown = useScore()
  const run = useRef(0) // id of the broadcast in progress, to stop a stale one
  const saved = useRef(false)
  const t = turns[i]
  const level = Math.min(RATES.length - 1, Math.floor(i / 4))

  const broadcast = async (k: number) => {
    const id = ++run.current
    setSoundError(false)
    stopRecorded(); if (canSpeak()) window.speechSynthesis.cancel()
    setPhase((p) => (p === 'answered' ? p : 'playing'))
    const cur = turns[k]
    const lv = Math.min(RATES.length - 1, Math.floor(k / 4))
    const rec = recorded(cur.item.id)
    if (rec) {
      const ok = await playRecorded(rec, PLAY_RATES[lv], setOnAir, () => run.current === id)
      if (run.current !== id) return
      setOnAir(null); setPhase((p) => (p === 'playing' ? 'waiting' : p))
      // the recording could not play (not loaded): say so — the device voice is often silent on iPhone
      setSoundError(!ok)
      return
    }
    if (!canSpeak()) { setOnAir(null); setPhase((p) => (p === 'playing' ? 'waiting' : p)); return }
    const rate = RATES[lv]
    setOnAir('voice'); await say(cur.before, rate); if (run.current !== id) return
    setOnAir('static'); await staticNoise(0.85); if (run.current !== id) return
    setOnAir('voice'); await say(cur.after, rate); if (run.current !== id) return
    setOnAir(null)
    setPhase((p) => (p === 'playing' ? 'waiting' : p))
  }

  useEffect(() => () => { run.current++; stopRecorded(); if (canSpeak()) window.speechSynthesis.cancel() }, [])

  const begin = () => { audio(); setStartedAt(new Date().toISOString()); setPhase('playing'); void broadcast(0) }

  const answer = (o: string) => {
    if (pick || (phase !== 'playing' && phase !== 'waiting')) return
    const ok = o === t.answer
    const isEarly = phase === 'playing'
    setPick(o); setEarly(ok && isEarly)
    if (ok) {
      const base = (replays ? 5 : 10) + (isEarly ? 5 : 0)
      const g = combo.hit(base); setGain(g); setPoints((p) => p + g); setRight((r) => r + 1)
      shown.add(g, document.querySelector(`[data-opt="${o}"]`), `♪ +${g}`, isEarly ? 'bg-orange text-ink' : 'bg-matcha text-ink')
    } else {
      combo.miss(); setGain(0)
      if (!missed.some((m) => m.item.id === t.item.id)) { setMissed((m) => [...m, t]); setTurns((ts) => requeue(ts, i, { ...t, options: shuffle(t.options) }, 3)) }
    }
    setPhase('answered')
  }

  const next = () => {
    run.current++; stopRecorded(); if (canSpeak()) window.speechSynthesis.cancel(); setOnAir(null)
    const k = i + 1
    if (k >= turns.length) {
      setPhase('over')
      if (!saved.current) { saved.current = true; void saveGame(sid, 'radio', points, Math.max(points, turns.length * 45), startedAt ? (Date.now() - Date.parse(startedAt)) / 1000 : 0) }
      return
    }
    setI(k); setPick(null); setEarly(false); setReplays(0); setGain(0)
    setPhase('playing'); void broadcast(k)
  }

  const replay = () => { if (phase === 'waiting' || phase === 'answered') { if (phase === 'waiting') setReplays((r) => r + 1); void broadcast(i) } }
  // after a sound error: load this broadcast again and play it (no half points — it was not her fault)
  const retry = async () => {
    setSoundError(false)
    const r = recorded(t.item.id)
    if (r) { stopRecorded(); if (player) player.src = ''; const ok = await preload(r.src); setLoaded((m) => ({ ...m, [t.item.id]: ok })) }
    void broadcast(i)
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (phase === 'intro' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); begin(); return }
      if (phase === 'answered' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next(); return }
      if (e.key === 'r' || e.key === 'R') { replay(); return }
      const k = '1234'.indexOf(e.key)
      if (k >= 0 && t?.options[k]) answer(t.options[k])
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  if (phase === 'over') {
    const escaped: Escaped[] = missed.map((m) => ({ key: m.item.id, en: m.answer, note: `${m.before} ${m.answer} ${m.after}` }))
    return (
      <GameShell title="Radio Static">
        <Result sid={sid} game="radio" startedAt={startedAt} score={points} label="points" onAgain={onAgain} bestCombo={combo.best} escaped={escaped}
          lines={<p className="font-semibold">{right}/{turns.length} caught through the static</p>} />
      </GameShell>
    )
  }

  if (phase === 'intro') {
    return (
      <GameShell title="Radio Static">
        <div className="my-auto py-8 text-center">
          <Dial onAir="static" big />
          <p className="mt-8 text-lg font-semibold">One word is lost in the static. Catch it.</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted" lang="uk">
            Звучить речення, одне слово в ньому заглушене шумом. Тексту не видно — тільки слух. Усі варіанти одного типу, тож вирішує зміст речення.
            Відповіла ще до кінця речення — +5. Повторити можна, але за половину балів. Краще в навушниках 🎧
          </p>
          {total > 0 && ready < total && !failed && <p className="mt-6 text-xs font-semibold text-muted" lang="uk">Завантажую звук… {ready}/{total}</p>}
          {failed > 0 && (
            <div className="mx-auto mt-6 max-w-sm rounded-2xl border-2 border-orange p-3 text-sm" lang="uk">
              <p className="font-bold">Не вдалося завантажити звук ({failed} з {total}).</p>
              <p className="mt-1 text-xs text-muted">Перевір інтернет або VPN — і спробуй ще раз.</p>
              <button className="btn btn-ghost mt-2 !min-h-9 text-sm" onClick={() => { setLoaded({}); loadAll(initial) }}>Спробувати ще раз</button>
            </div>
          )}
          <button className="btn btn-primary mt-8 !min-h-14 !px-10 text-lg" onClick={begin}>On air</button>
        </div>
      </GameShell>
    )
  }

  return (
    <GameShell title="Radio Static" right={<span className="flex items-center gap-3"><ComboBadge streak={combo.streak} /><span className="text-muted">{Math.min(i + 1, turns.length)}/{turns.length}</span><ScoreCounter value={shown.value} k={shown.k} tone="matcha" /></span>}>
      <div className="mt-2 flex items-center justify-between text-xs font-bold text-muted">
        <span>{i >= initial.length ? <span className="rounded-full bg-orange px-2 py-0.5 text-ink">Comeback</span> : `speed ${['normal', 'faster', 'fast'][level]}`}</span>
        <span lang="uk">{replays ? 'повтор — половина балів' : ''}</span>
      </div>
      <div className="my-auto py-6">
        <Dial onAir={onAir} />
        <div className="mx-auto mt-6 min-h-24 max-w-xl text-center">
          {phase === 'answered' ? (
            <p className="pop text-lg leading-relaxed md:text-xl">
              {t.before} <b className={`rounded-lg px-1.5 ${pick === t.answer ? 'bg-matcha text-ink' : 'bg-orange text-ink'}`}>{t.answer}</b> {t.after}
            </p>
          ) : (
            soundError && phase === 'waiting' ? (
              <div className="pop mx-auto max-w-sm rounded-2xl border-2 border-orange p-3 text-sm" lang="uk">
                <p className="font-bold">Не вдалося завантажити звук.</p>
                <p className="mt-1 text-xs text-muted">Перевір інтернет або VPN і гучність телефона.</p>
                <button className="btn btn-primary mt-2 !min-h-10 text-sm" onClick={() => void retry()}>🔁 Спробувати ще раз</button>
              </div>
            ) : <p className="text-sm text-muted" lang="uk">{phase === 'playing' ? 'Слухай… можна відповідати вже зараз.' : 'Яке слово сховалось у шумі?'}</p>
          )}
          {phase === 'answered' && (
            <p className="mt-2 text-sm font-bold">{pick === t.answer ? <span className="text-accent">+{gain}{early ? ' · early catch' : ''}</span> : <span lang="uk">Ти обрала «{pick}». Послухай ще раз і зверни увагу на контекст.</span>}</p>
          )}
        </div>
      </div>
      <div className="safe-bottom">
        <div className="grid grid-cols-2 gap-3">
          {t.options.map((o, k) => {
            const st = phase === 'answered' ? (o === t.answer ? 'border-matcha bg-matcha text-ink' : o === pick ? 'shake border-orange-700 bg-orange-100 text-ink' : 'border-line opacity-40') : 'border-line bg-card hover:border-orange'
            return (
              <button key={o} data-opt={o} onClick={() => answer(o)} className={`flex min-h-16 items-center justify-center gap-2 rounded-2xl border-2 px-3 text-lg font-bold transition-colors ${st}`}>
                <span className="kbd hidden md:inline">{k + 1}</span>{o}
              </button>
            )
          })}
        </div>
        <div className="mt-3 flex justify-center gap-3">
          <button onClick={replay} disabled={phase === 'playing'} className="btn btn-ghost disabled:opacity-40">🔁 Replay <span className="kbd ml-1 hidden md:inline">R</span></button>
          {phase === 'answered' && <button onClick={next} className="btn btn-dark !px-8" autoFocus>Next → <span className="kbd ml-1 hidden md:inline">Enter</span></button>}
        </div>
      </div>
    </GameShell>
  )
}

/** The radio: equaliser bars while the voice speaks, fuzz while the static plays. */
function Dial({ onAir, big }: { onAir: 'voice' | 'static' | null; big?: boolean }) {
  const bars = 13
  return (
    <div className={`mx-auto flex items-center justify-center gap-4 rounded-3xl bg-fg px-6 text-bg ${big ? 'h-36 w-72' : 'h-28 w-64'}`}>
      <span className="text-3xl">📻</span>
      <div className="flex h-14 items-end gap-1">
        {Array.from({ length: bars }, (_, k) => (
          <span key={k} className={`w-1.5 rounded-full ${onAir === 'static' ? 'radio-fuzz bg-orange' : onAir === 'voice' ? 'radio-eq bg-matcha' : 'bg-bg/30'}`}
            style={{ height: onAir ? undefined : '18%', animationDelay: `${(k * 83) % 400}ms` }} />
        ))}
      </div>
      <span className={`text-[10px] font-black uppercase tracking-widest ${onAir ? 'text-orange' : 'opacity-40'}`}>{onAir === 'static' ? 'ksshh' : onAir ? 'on air' : 'off'}</span>
    </div>
  )
}
