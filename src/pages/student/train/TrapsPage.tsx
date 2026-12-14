import { useState } from 'react'
import { useSingleOpen } from '../../../ui/singleOpen'
import { Link, useSearchParams } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { SelfMark } from '../../../ui/Secret'
import { useSession } from '../../../app/session'
import { useSettings } from '../../../lib/hooks'
import { readInfo } from '../../../lib/info'
import { TRAP_EXAMPLES, type TrapExample } from '../../../content/trapExamples'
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
  const [open, setOpen, box] = useSingleOpen<string | null>(null)
  return (
    <ul ref={box} className="mt-4 grid gap-2.5 md:grid-cols-2">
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
                <Example ex={TRAP_EXAMPLES[`${section.id}:${c.code}`]} />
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

/** The example as on the test: the text, the question and four options.
    The trap is highlighted and crossed out, the right answer is marked, the other two are blurred. */
function Example({ ex }: { ex?: TrapExample }) {
  if (!ex) return null
  return (
    <div className="flex flex-col gap-2 text-sm">
      {ex.text && <div lang="en" className="rounded-2xl bg-grey-200/60 p-3 font-semibold dark:bg-ink-800">{ex.text}</div>}
      <div lang="en" className="font-bold">{ex.q}</div>
      <ol className="flex flex-col gap-1.5">
        {ex.o.map((o, k) => {
          const right = k === ex.a, trap = k === ex.t
          return (
            <li key={k} lang="en" className={`flex items-center gap-2 rounded-xl px-3 py-2 ${right ? 'bg-matcha text-ink' : trap ? 'border-2 border-orange' : 'border border-line opacity-60 blur-[2px]'}`} aria-hidden={!right && !trap}>
              <span className="font-black">{'ABCD'[k]}</span>
              <span className={`flex-1 font-semibold ${trap ? 'line-through decoration-orange decoration-2' : ''}`}>{o}</span>
              {right && <span className="text-xs font-black">✓ правильно</span>}
              {trap && <span className="shrink-0 rounded-full bg-orange px-2 py-0.5 text-[10px] font-black uppercase text-ink">пастка</span>}
            </li>
          )
        })}
      </ol>
      <p className="text-muted" lang="uk">{ex.why}</p>
    </div>
  )
}
