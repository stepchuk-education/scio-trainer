import { useEffect, type ReactNode } from 'react'
import { Marker, HandUnderline } from './Ink'

/* “How it works”: the visual language of the platform in seven lines.
   Shown once on the first visit and always available from the menu. */

const Row = ({ sample, title, text }: { sample: ReactNode; title: string; text: ReactNode }) => (
  <li className="grid grid-cols-[5.5rem_1fr] items-center gap-4 py-3">
    <div className="flex justify-center">{sample}</div>
    <div>
      <div className="font-black">{title}</div>
      <div className="text-sm font-semibold text-muted" lang="uk">{text}</div>
    </div>
  </li>
)

export function GuideList() {
  return (
    <ul className="divide-y divide-line">
      <Row sample={<span className="rounded-full bg-matcha px-3 py-1 text-xs font-black text-ink">✓ Зрозуміло</span>}
        title="Matcha = all good" text="Зрозуміла, вивчила, йдеш за планом." />
      <Row sample={<span className="rounded-full bg-orange px-3 py-1 text-xs font-black text-ink">↻ To do</span>}
        title="Orange = work on it" text="Треба зробити, повторити або ще не починала." />
      <Row sample={<span className="attn whitespace-nowrap rounded-full border-2 border-orange px-3 py-1 text-xs font-black">почни тут</span>}
        title="Pulsing = start here" text="Застосунок показує, з чого почати саме зараз." />
      <Row sample={<span className="rounded-xl bg-fg px-3 py-2 text-xs font-black text-bg">💡 Секретик</span>}
        title="Light block = theory" text="Секретики й правила: прочитай і постав позначку ✓ ↻ ?" />
      <Row sample={<span className="relative rounded-xl border border-line px-3 py-2 text-xs font-black"><span className="opacity-40 blur-[2px]">Тиждень 5</span><span className="absolute inset-0 grid place-items-center">🔒</span></span>}
        title="Blurred + 🔒 = later" text="Відкриється за програмою, дата на картці." />
      <Row sample={<span className="text-sm"><Marker>train</Marker></span>}
        title="Highlighter & underline" text={<>Маркер — куди дивитися, <HandUnderline>підкреслення</HandUnderline> — висновок.</>} />
      <Row sample={<span className="whitespace-nowrap rounded-full bg-orange px-3 py-1 text-xs font-black text-ink">+ Мої слова</span>}
        title="Unknown word?" text="Виділи його в будь-якому тексті — і додай у свій словник." />
    </ul>
  )
}

export function GuideFooter() {
  return (
    <p className="mt-3 text-xs font-semibold text-muted" lang="uk">
      Щодня: <b className="text-fg">Сьогодні</b> → картки слів → завдання з позначкою «почни тут». Бали рахуються як на іспиті SCIO: +1 / −⅓ / 0.
    </p>
  )
}

/** The same content as a window (first visit). */
export function GuideModal({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 backdrop-blur-md md:items-center" onClick={onClose}>
      <div className="pop flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between gap-3 bg-matcha px-5 py-3 text-ink">
          <div><div className="text-[11px] font-bold uppercase tracking-wider opacity-70">Ласкаво просимо</div><div className="h-title text-xl">Як це працює</div></div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-2"><GuideList /><GuideFooter /></div>
        <div className="safe-bottom flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <span className="text-xs text-muted" lang="uk">Завжди є в меню: How it works</span>
          <button className="btn btn-dark !px-8" onClick={onClose} autoFocus>Зрозуміло →</button>
        </div>
      </div>
    </div>
  )
}
