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
  return (
    <div className="pop relative mb-6 flex flex-wrap items-center gap-3 rounded-3xl border border-dashed border-orange p-4 pr-12" lang="uk">
      <span className="text-2xl">🔔</span>
      <div className="min-w-0 flex-1 text-sm">
        <div className="font-bold">Щоденне нагадування?</div>
        <div className="text-muted">{support === 'ios-install' ? 'На iPhone вони працюють, коли SCIO додано на головний екран: Safari → «Поділитися» → «На початковий екран».' : 'Одне коротке нагадування на день — про слова, серію днів чи гру. Годину можна обрати в Settings (за замовчуванням 19:00).'}</div>
        {msg && <div className="mt-1 text-xs font-semibold">{msg}</div>}
      </div>
      {support === 'ok'
        ? <button className="btn btn-primary !min-h-10" onClick={async () => { const r = await subscribe(userId); if (r === 'ok') close(); else setMsg(r === 'denied' ? 'Дозволь сповіщення для цього сайту в налаштуваннях і спробуй ще раз.' : r === 'no-key' ? 'Сповіщення ще не налаштовані — спробуй пізніше.' : 'Не вийшло — спробуй у Settings.') }}>Turn on</button>
        : <Link to="/settings" className="btn btn-ghost !min-h-10" onClick={close}>How?</Link>}
      <button onClick={close} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-line text-sm" aria-label="Close">✕</button>
    </div>
  )
}
