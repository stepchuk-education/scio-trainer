import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { SelfMark } from '../../../ui/Secret'
import { useSession } from '../../../app/session'
import { useSettings } from '../../../lib/hooks'
import { readInfo } from '../../../lib/info'
import { TRAP_SECTIONS, type TrapSection } from '../../../content/trapCatalog'

/* The traps of the SCIO tests: how the wrong options are built, and how to catch them.
   Sections by test — a student sees only her own test(s); the teacher sees all.
   Read before you start, come back any time. Every wrong answer in a drill names its trap and links here. */

export default function TrapsPage() {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const tests = profile!.role === 'teacher' ? 'both' : readInfo(settings)?.tests ?? 'both'
  const sections = TRAP_SECTIONS.filter((s) => tests === 'both' || s.exam === tests)
  const [params, setParams] = useSearchParams()
  const sel = sections.find((s) => s.id === params.get('s')) ?? sections[0]
  const pick = (s: TrapSection) => setParams({ s: s.id }, { replace: true })
  const both = sections.some((s) => s.exam === 'en') && sections.some((s) => s.exam === 'gap')

  return (
    <div className="mx-auto max-w-3xl">
      <BackLink fallback="/train/c/theory" />
      <div className="eyebrow mt-6">🪤 {both ? 'English & GAP' : sel.exam === 'gap' ? 'GAP' : 'English'}</div>
      <h1 className="h-display mt-2 text-4xl md:text-6xl">Traps<span className="text-orange">.</span></h1>
      <p className="mt-2 max-w-xl text-lg font-semibold text-muted" lang="uk">
        У справжньому тесті SCIO хибні варіанти будуються за кількома схемами. Знаєш схему — бачиш пастку й викреслюєш її з причиною.
      </p>
      <p className="hand mt-3 text-2xl text-accent">one trap = one reason to ✕</p>

      {sections.length > 1 && (
        <div className="mt-6 flex flex-wrap gap-1.5">
          {sections.map((s) => (
            <button key={s.id} onClick={() => pick(s)} aria-pressed={sel.id === s.id}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${sel.id === s.id ? 'bg-fg text-bg' : 'border border-line'}`}>
              {both && <span className="mr-1 text-[10px] font-black uppercase opacity-60">{s.exam === 'gap' ? 'GAP' : 'EN'}</span>}{s.title.replace('GAP · ', '')}
            </button>
          ))}
        </div>
      )}
      <p className="mt-3 text-sm text-muted" lang="uk">{sel.ua}</p>

      <Cards key={sel.id} section={sel} />

      {/* opening and time are counted for the teacher (topic “traps”) */}
      <div className="mt-6"><SelfMark topic="traps" /></div>
      <div className="mt-6 flex flex-wrap gap-2">
        {sel.id === 'rl' && <><Link to="/train/drill/en_short_texts" className="btn btn-primary">Try it · Short texts</Link><Link to="/train/drill/en_listening" className="btn btn-ghost">Try it · Listening</Link></>}
        {sel.id === 'uoe' && <><Link to="/train/drill/en_gap_text" className="btn btn-primary">Try it · Gap texts</Link><Link to="/train/drill/en_sentence_gap" className="btn btn-ghost">Try it · Sentence gaps</Link></>}
        {sel.id === 'gapv' && <><Link to="/train/drill/gap_analogies" className="btn btn-primary">Try it · Analogies</Link><Link to="/train/drill/gap_syn_ant" className="btn btn-ghost">Try it · Synonym + antonym</Link></>}
        {sel.id === 'gapa' && <><Link to="/train/drill/gap_compare" className="btn btn-primary">Try it · Comparing values</Link><Link to="/train/drill/gap_sufficiency" className="btn btn-ghost">Try it · Enough info?</Link></>}
      </div>
    </div>
  )
}

function Cards({ section }: { section: TrapSection }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <ul className="mt-4 grid gap-2.5 md:grid-cols-2">
      {section.cards.map((c, k) => {
        const on = open === c.code
        return (
          <li key={c.code} className={`rounded-3xl border ${on ? 'border-orange md:col-span-2' : 'border-line'} bg-card`}>
            <button onClick={() => setOpen(on ? null : c.code)} className="flex w-full items-start gap-3 p-4 text-left" aria-expanded={on}>
              <span className="h-display text-2xl text-orange">{k + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-black">{c.en}</span>
                <span className="block text-sm text-muted" lang="uk">{c.ua}</span>
              </span>
              <span className="text-muted">{on ? '▴' : '▾'}</span>
            </button>
            {on && (
              <div className="pop grid gap-3 border-t border-line p-4 md:grid-cols-2" lang="uk">
                <div className="flex flex-col gap-2 text-sm">
                  <div className="rounded-2xl bg-grey-200/60 p-3 dark:bg-ink-800"><div className="text-[10px] font-black uppercase tracking-wider text-muted">Завдання</div><div className="font-semibold">{c.text}</div></div>
                  <div className="rounded-2xl border-2 border-orange p-3"><div className="text-[10px] font-black uppercase tracking-wider text-accent">Пастка</div><div className="font-semibold line-through decoration-orange decoration-2">{c.trap}</div></div>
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
  )
}
