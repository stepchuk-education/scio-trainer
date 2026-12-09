import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isSubscribed, pushSupport, subscribe } from '../lib/push'

/* A one-time, dismissible offer on Today: turn on reminders (or, on iPhone, add SCIO to the home screen first). */
const KEY = 'scio.pushNudge'

export default function ReminderNudge({ userId }: { userId: string }) {
  const support = pushSupport()
  const [show, setShow] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (localStorage.getItem(KEY) || (support !== 'ok' && support !== 'ios-install')) return
    if (support === 'ios-install') { setShow(true); return }
    void isSubscribed().then((on) => setShow(!on))
  }, [support])
  if (!show) return null
  const close = () => { localStorage.setItem(KEY, '1'); setShow(false) }
  // a calm, compact row: icon · one line · one button · ✕
  return (
    <div className="pop mb-6 flex items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2.5" lang="uk">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-orange-100 text-base">🔔</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-bold">{support === 'ios-install' ? 'Reminders on iPhone' : 'Daily reminder at 19:00?'}</div>
        <div className="truncate text-xs text-muted">{msg || (support === 'ios-install' ? 'Спершу додай SCIO на головний екран' : 'Одне коротке на день · годину зміниш у Settings')}</div>
      </div>
      {support === 'ok'
        ? <button className="shrink-0 rounded-full bg-orange px-3.5 py-1.5 text-xs font-black text-ink" onClick={async () => { const r = await subscribe(userId); if (r === 'ok') close(); else setMsg(r === 'denied' ? 'Дозволь сповіщення в налаштуваннях телефона' : r === 'no-key' ? 'Ще не налаштовано — спробуй пізніше' : 'Не вийшло — спробуй у Settings') }}>Turn on</button>
        : <Link to="/settings" className="shrink-0 rounded-full border border-line px-3.5 py-1.5 text-xs font-black" onClick={close}>How?</Link>}
      <button onClick={close} className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm text-muted hover:text-fg" aria-label="Close">✕</button>
    </div>
  )
}
