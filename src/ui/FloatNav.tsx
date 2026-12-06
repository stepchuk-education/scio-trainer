import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useBack } from './Back'

/** Teacher pages are long: a floating “back” and “to the top / bottom” that are always within reach. */
export default function FloatNav() {
  const loc = useLocation()
  const back = useBack('/')
  const [y, setY] = useState(0)
  useEffect(() => {
    const on = () => setY(window.scrollY)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const atBottom = typeof document !== 'undefined' && y + window.innerHeight >= document.documentElement.scrollHeight - 80
  const long = typeof document !== 'undefined' && document.documentElement.scrollHeight > window.innerHeight * 1.5
  const btn = 'grid h-11 w-11 place-items-center rounded-full border border-line bg-bg/85 text-lg font-black shadow-lg backdrop-blur-md transition hover:bg-fg hover:text-bg'
  if (loc.pathname === '/' && !long) return null
  return (
    <div className="fixed bottom-24 right-4 z-30 flex flex-col gap-2 md:bottom-6 md:right-6">
      {loc.pathname !== '/' && y > 200 && <button className={btn} onClick={back} aria-label="Назад" title="Назад">←</button>}
      {long && (y > 200
        ? <button className={btn} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Вгору" title="Вгору">↑</button>
        : !atBottom && <button className={btn} onClick={() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })} aria-label="Вниз" title="Вниз">↓</button>)}
    </div>
  )
}
