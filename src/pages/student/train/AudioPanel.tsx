import { useEffect, useRef, useState } from 'react'
import type { McqItem } from '../../../lib/items'

/**
 * Exam-style player: one button starts the recording, it plays twice with a short pause.
 * After the two plays, extra listening is allowed only once the question is answered (practice).
 */
export default function AudioPanel({ item, siblings, current, checked }: { item: McqItem; siblings: McqItem[]; current: number; checked: boolean }) {
  const a = item.audio!
  const el = useRef<HTMLAudioElement>(null)
  const [plays, setPlays] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [pause, setPause] = useState(false)
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const [showText, setShowText] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => { setShowText(false) }, [current])

  const start = () => { const e = el.current; if (!e) return; e.currentTime = 0; void e.play().catch(() => setError(true)) }
  const onEnded = () => {
    setPlaying(false)
    const n = plays + 1
    setPlays(n)
    if (n === 1) { setPause(true); setTimeout(() => { setPause(false); start() }, 3000) }
  }
  const examDone = plays >= 2
  const canPlay = !playing && !pause && (plays === 0 || (examDone && checked))

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-line bg-card p-5">
      <div className="eyebrow">{a.title}</div>
      <audio ref={el} src={a.src} preload="auto" onPlay={() => setPlaying(true)} onEnded={onEnded} onError={() => setError(true)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <div className="flex items-center gap-4">
        <button onClick={start} disabled={!canPlay}
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-2xl ${canPlay ? 'bg-orange text-ink' : 'bg-grey-200 text-muted dark:bg-ink-800'}`} aria-label="Play">
          {playing ? '♪' : '▶'}
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold">
            {plays === 0 && !playing && 'Натисни ▶ — запис звучить двічі'}
            {playing && `Playing · ${plays + 1} of 2`}
            {pause && 'Друге прослуховування за 3 секунди…'}
            {examDone && !playing && (checked ? 'Прозвучало двічі · можна послухати ще (лише в тренуванні)' : 'Прозвучало двічі — відповідай')}
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange" style={{ width: dur ? `${(t / dur) * 100}%` : '0%' }} /></div>
          <div className="mt-1 text-xs text-muted" lang="uk">{plays === 0 ? 'Як на іспиті: запис звучить двічі. Спершу прочитай питання.' : 'Не встигла — не панікуй, переходь до наступного питання.'}</div>
        </div>
      </div>
      {checked && current < siblings.length - 1 && <p className="text-xs text-muted" lang="uk">Транскрипт відкриється після останнього питання.</p>}
      {error && <p className="text-sm font-bold text-orange-700">Не вдалося завантажити аудіо. Перевір інтернет і спробуй ще раз.</p>}

      {siblings.length > 1 && (
        <div>
          <div className="eyebrow mb-2">Питання до цього запису</div>
          <ol className="space-y-1 text-sm">
            {siblings.map((s, k) => <li key={s.id} className={k === current ? 'font-bold text-accent' : 'text-muted'}>{k + 1}. {s.stem}</li>)}
          </ol>
        </div>
      )}

      {checked && current === siblings.length - 1 && (
        <div>
          <button className="text-sm font-bold underline" onClick={() => setShowText((x) => !x)}>{showText ? 'Сховати текст запису' : 'Показати текст запису'}</button>
          {showText && (
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-sm leading-relaxed">
              {a.transcript.map(([who, line], k) => <p key={k}><b>{who}:</b> {line}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
