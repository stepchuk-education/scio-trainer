import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { TRAP_UI, type TrapCode } from '../../../content/traps'
import { SelfMark } from '../../../ui/Secret'

/* Reading & Listening traps: the 9 ways the wrong options are built in the real SCIO test.
   Read before you start, come back any time. Every wrong answer in a drill names its trap and links here. */

interface Card { code: TrapCode; hunt: string; text: string; trap: string; why: string }
const CARDS: Card[] = [
  { code: 'nm', hunt: 'Покажи пальцем речення, де це сказано. Не можеш — ✕.', text: 'Our café opens at 8 and serves breakfast until 11.', trap: 'The café is popular with students.', why: 'Може, й так — але в тексті про студентів ані слова.' },
  { code: 'op', hunt: 'Обведи слова-перевертні: not, never, rarely, hardly, free, no longer, few.', text: 'He rarely misses a training session.', trap: 'He often misses training.', why: 'rarely misses = майже завжди приходить.' },
  { code: 'wd', hunt: 'Перевір хто? коли? скільки? чому? Одна інша деталь — і ✕.', text: 'The bridge was built in two years, in 1998.', trap: 'The bridge took ten years to build.', why: 'Тема та сама, а число інше.' },
  { code: 'ex', hunt: 'Обведи all, only, never, always, completely, certain. Текст каже так само сильно?', text: 'Most participants found the course useful.', trap: 'All participants liked the course.', why: 'most ≠ all. І «may» в тексті ≠ «will» у варіанті.' },
  { code: 'ht', hunt: 'Розріж варіант на частини. Правильний — лише якщо правильна кожна частина.', text: 'The museum is free, but special exhibitions need a ticket.', trap: 'The museum is free, including all exhibitions.', why: 'Перша половина правда, друга — ні.' },
  { code: 'ec', hunt: 'Ті самі слова, що в тексті? Не викреслюй одразу — перевір двічі, чи це той самий сенс.', text: 'I thought I’d missed the train, but it was late.', trap: 'She missed the train.', why: 'Слово «missed» є, але сенс протилежний. Правильна відповідь зазвичай сказана іншими словами.' },
  { code: 'na', hunt: 'Перечитай питання. Варіант правдивий — але чи відповідає саме на нього?', text: 'Sara can’t come to the meeting. Could you tell me what’s decided about the office?', trap: 'Why is Sara writing? — To ask about the office.', why: 'Вона про це питає, але головна мета листа — пояснити, що не прийде.' },
  { code: 'ce', hunt: 'Намалюй стрілку з тексту: що → до чого призвело. У варіанті стрілка в той самий бік?', text: 'Stricter rules led to the growth of an illegal market.', trap: 'The illegal market led to stricter rules.', why: 'Причину й наслідок переставили. І «пов’язано з» ≠ «спричиняє».' },
  { code: 'ws', hunt: 'Чия це думка? Знайди ім’я в тексті і читай тільки цю людину. Слова previously, used to, contrary to — сигнал старої думки.', text: 'Critics say the plan is too expensive. The mayor disagrees.', trap: 'The mayor thinks the plan is too expensive.', why: 'Це думка критиків, не мера.' },
]

export default function TrapsPage() {
  const [open, setOpen] = useState<TrapCode | null>(null)
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink fallback="/train/c/theory" />
      <div className="eyebrow mt-6">🪤 Reading & Listening</div>
      <h1 className="h-display mt-2 text-4xl md:text-6xl">Traps<span className="text-orange">.</span></h1>
      <p className="mt-2 max-w-xl text-lg font-semibold text-muted" lang="uk">
        У справжньому тесті SCIO хибні варіанти будуються за кількома схемами. Знаєш схему — бачиш пастку й викреслюєш її з причиною.
      </p>
      <p className="hand mt-3 text-2xl text-accent">one trap = one reason to ✕</p>
      <ul className="mt-6 grid gap-2.5 md:grid-cols-2">
        {CARDS.map((c, k) => {
          const ui = TRAP_UI[c.code]
          const on = open === c.code
          return (
            <li key={c.code} className={`rounded-3xl border ${on ? 'border-orange md:col-span-2' : 'border-line'} bg-card`}>
              <button onClick={() => setOpen(on ? null : c.code)} className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={on}>
                <span className="h-display text-2xl text-orange">{k + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-black">{ui.en}</span>
                  <span className="block text-sm text-muted" lang="uk">{ui.tip}</span>
                </span>
                <span className="text-muted">{on ? '▴' : '▾'}</span>
              </button>
              {on && (
                <div className="pop grid gap-3 border-t border-line p-4 md:grid-cols-2" lang="uk">
                  <div className="flex flex-col gap-2 text-sm">
                    <div className="rounded-2xl bg-grey-200/60 p-3 dark:bg-ink-800"><div className="text-[10px] font-black uppercase tracking-wider text-muted">У тексті</div><div lang="en" className="font-semibold">{c.text}</div></div>
                    <div className="rounded-2xl border-2 border-orange p-3"><div className="text-[10px] font-black uppercase tracking-wider text-accent">Пастка</div><div lang="en" className="font-semibold line-through decoration-orange decoration-2">{c.trap}</div></div>
                    <p className="text-muted">{c.why}</p>
                  </div>
                  <div className="rounded-2xl bg-fg p-4 text-bg">
                    <div className="text-[10px] font-black uppercase tracking-wider opacity-60">Як ловити</div>
                    <p className="mt-1 font-bold">{c.hunt}</p>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {/* opening and time are counted for the teacher (topic “traps”) */}
      <div className="mt-6"><SelfMark topic="traps" /></div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link to="/train/drill/en_short_texts" className="btn btn-primary">Try it · Short texts</Link>
        <Link to="/train/drill/en_listening" className="btn btn-ghost">Try it · Listening</Link>
      </div>
    </div>
  )
}
