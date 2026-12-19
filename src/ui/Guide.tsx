import Rules from '../pages/student/Rules'
import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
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
      <Row sample={<span className="rounded-full bg-matcha px-3 py-1 text-xs font-black text-ink">✓ Got it</span>}
        title="Matcha = all good" text="Зрозуміла, вивчила, йдеш за планом." />
      <Row sample={<span className="rounded-full bg-orange px-3 py-1 text-xs font-black text-ink">↻ To do</span>}
        title="Orange = work on it" text="Треба зробити, повторити або ще не починала." />
      <Row sample={<span className="hand flex -rotate-2 items-center gap-1.5 whitespace-nowrap text-2xl leading-none text-accent"><span className="h-1.5 w-1.5 rounded-full bg-orange" />start here</span>}
        title="start here = почни звідси" text="Рядок із цим рукописним написом і помаранчевим світінням — з чого почати саме зараз." />
      <Row sample={<span className="rounded-xl bg-fg px-3 py-2 text-xs font-black text-bg">💡 Secret</span>}
        title="Light block = theory" text="Секретики й правила: прочитай і постав позначку ✓ ↻ ?" />
      <Row sample={<span className="relative rounded-xl border border-line px-3 py-2 text-xs font-black"><span className="opacity-40 blur-[2px]">Week 5</span><span className="absolute inset-0 grid place-items-center">🔒</span></span>}
        title="Blurred + 🔒 = later" text="Відкриється за програмою, дата на картці." />
      <Row sample={<span className="text-sm"><Marker>train</Marker></span>}
        title="Highlighter & underline" text={<>Маркер — куди дивитися, <HandUnderline>підкреслення</HandUnderline> — висновок.</>} />
      <Row sample={<span className="rounded-full bg-orange px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-ink">Today</span>}
        title="TODAY = на сьогодні" text="Що варто зробити саме сьогодні, щоб тиждень ішов рівно." />
      <Row sample={<span className="whitespace-nowrap rounded-xl border-2 border-orange bg-orange/10 px-3 py-2 text-xs font-black">★ Mock test</span>}
        title="★ Orange frame = mock test" text="Обов’язковий пробний тест у застосунку. Рахується в середній бал пробних." />
      <Row sample={<span className="whitespace-nowrap rounded-xl border border-line px-3 py-2 text-xs font-black">📄 SCIO</span>}
        title="📄 = official SCIO test" text="Справжній тест SCIO (PDF): розбір і самоаналіз, у середній бал не йде." />
      <Row sample={<span className="whitespace-nowrap rounded-xl border border-matcha bg-matcha/25 px-3 py-2 text-xs font-black">↑ Підтягнути</span>}
        title="Green row = Підтягнути" text="Що вже опрацьовано, але ще не засвоєно. Не борг — шлях до 100%." />
      <Row sample={<span className="flex gap-1"><span className="grid h-6 w-6 place-items-center rounded-full bg-matcha text-xs font-black text-ink">✓</span><span className="grid h-6 w-6 place-items-center rounded-full bg-orange text-xs font-black text-ink">↻</span><span className="grid h-6 w-6 place-items-center rounded-full bg-orange-700 text-xs font-black text-white">?</span></span>}
        title="✓ ↻ ? = твоя позначка" text="Зрозуміло · треба повторити · не розумію. ↻ і ? потрапляють у «Підтягнути»." />
      <Row sample={<span className="flex gap-1"><span className="h-4 w-4 rounded bg-matcha" /><span className="h-4 w-4 rounded bg-orange-100" /><span className="h-4 w-4 rounded bg-orange" /></span>}
        title="Точність" text="75%+ — усе добре · 50–74% — нестабільно · нижче 50% — попрацювати." />
      <Row sample={<span className="whitespace-nowrap rounded-full bg-orange px-3 py-1 text-xs font-black text-ink">+ My words</span>}
        title="Unknown word?" text="Виділи його в будь-якому тексті — і додай у свій словник." />
    </ul>
  )
}

/** “How the app works” in six cards: the programme, a day, tests, points, “pull up”, the teacher. */
const CARDS: Array<[string, string, ReactNode]> = [
  ['🗓', '8 тижнів до тесту', <>Щопонеділка відкривається новий тиждень: слова, теорія і секретики, завдання як на тесті, а в неділю — воркаут по словах тижня.</>],
  ['☀️', 'Щодня ≈ 30–60 хв', <><b>Today</b> → слова (5, 10 чи 15 на день) → завдання з позначкою <b>Start here</b> → ігри 15 хв. Решта — бонус.</>],
  ['★', 'Тести', <><b>4 обов’язкові пробні</b> у застосунку (English і GAP), як справжній іспит. Плюс <b>3 офіційні тести SCIO</b> — розбір реального формату.</>],
  ['📊', 'Бали', <><b>Бали тижня /100</b>: матеріал 40 · якість 25 · час 20 · регулярність 15. <b>Готовність %</b> — за весь курс. У тестах — як на SCIO: +1 / −⅓ / 0, словотвір без штрафу.</>],
  ['↑', 'Підтягнути', <>Слова, що не вдалися, завдання з помилкою, теорія з ↻ або ?. Завдання тижня вже зараховані — тут лише шлях до 100%.</>],
  ['👩‍🏫', 'Викладач поруч', <>Викладач бачить твій прогрес і нотатки (🚩 — важливе питання). Нагадування приходять не частіше двох на день і не пізніше 21:00.</>],
]

export function GuideOverview() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {CARDS.map(([i, h, t]) => (
        <div key={h} className="rounded-2xl border border-line bg-card p-4">
          <div className="flex items-center gap-2"><span className="text-xl">{i}</span><span className="font-black">{h}</span></div>
          <p className="mt-1 text-sm font-semibold text-muted" lang="uk">{t}</p>
        </div>
      ))}
    </div>
  )
}

/** The two parts side by side: how it works / what the marks mean. */
export function GuideTabs({ initial = 'about' }: { initial?: 'about' | 'legend' | 'rules' }) {
  const [tab, setTab] = useState<'about' | 'legend' | 'rules'>(initial)
  return (
    <div>
      <div className="mb-3 inline-flex rounded-full border border-line p-1 text-sm font-bold">
        {([['about', 'Наш підхід'], ['legend', 'Позначки'], ['rules', 'Правила']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 ${tab === k ? 'bg-fg text-bg' : ''}`}>{l}</button>
        ))}
      </div>
      {/* the test's official rules (and her own 3 rules) live here too: on a phone there is no separate menu item */}
      {tab === 'about' ? <GuideOverview /> : tab === 'rules' ? <Rules /> : <div className="rounded-3xl border border-line bg-card px-5 py-1"><GuideList /></div>}
    </div>
  )
}

/** The “?” on every page: what is glowing here — the legend in a sheet, open at any moment. */
export function LegendButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Що означають позначки?" title="Що означають позначки?" className={`grid h-8 w-8 place-items-center rounded-full border border-line bg-bg text-sm font-black shadow-sm hover:border-fg ${className}`}>?</button>
      {open && createPortal(
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 p-3 backdrop-blur-sm md:items-center" onClick={() => setOpen(false)}>
          <div className="pop flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
              <div className="h-title text-lg">Що означають позначки</div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full border border-line">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-1"><GuideList /></div>
            <div className="safe-bottom border-t border-line px-5 py-3 text-sm"><Link to="/guide" onClick={() => setOpen(false)} className="font-bold underline">Як працює застосунок →</Link></div>
          </div>
        </div>, document.body)}
    </>
  )
}

export function GuideFooter() {
  return (
    <p className="mt-3 text-xs font-semibold text-muted" lang="uk">
      Щодня: <b className="text-fg">Today</b> → картки слів → завдання з «Start here». Бали рахуються як на іспиті SCIO: +1 / −⅓ / 0.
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
          <div><div className="text-[11px] font-bold uppercase tracking-wider opacity-70">Welcome</div><div className="h-title text-xl">How it works</div></div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-black/10 text-lg">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-3"><GuideTabs /></div>
        <div className="safe-bottom flex items-center justify-between gap-3 border-t border-line px-5 py-3">
          <span className="text-xs text-muted" lang="uk">Завжди є в меню: How it works · і кнопка «?» угорі</span>
          <button className="btn btn-dark !px-8" onClick={onClose} autoFocus>Got it →</button>
        </div>
      </div>
    </div>
  )
}
