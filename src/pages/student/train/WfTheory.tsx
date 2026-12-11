import { Link, useParams } from 'react-router-dom'
import { HandUnderline } from '../../../ui/Ink'
import { BackLink } from '../../../ui/Back'
import { theoryOf, SIGNALS, POS_UI, type Pos } from '../../../content/wfTheory'
import { WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { Explain, InlineDiff } from '../../../ui/Explain'
import { Card } from '../../../ui/kit'
import { SelfMark } from '../../../ui/Secret'
import { Gate } from '../../../ui/Gate'
import { FAMILIES } from './Builder'

const PosChip = ({ p }: { p: Pos }) => <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-black uppercase tracking-wide ${POS_UI[p].cls}`}>{POS_UI[p].en}</span>

export default function WfTheory() {
  const { group = 'noun' } = useParams() as { group: WfGroup }
  const t = theoryOf(group)
  const meta = WF_GROUPS[group]
  if (!t || !meta) return <p>Not found. <Link to="/train/c/uoe?f=wf" className="underline">Back</Link></p>
  return (
    <Gate week={meta.week}>
      <div className="mx-auto max-w-4xl">
        <BackLink fallback="/train/c/uoe?f=wf" />
        <div className="eyebrow mt-6">Theory · week {meta.week}</div>
        <h1 className="h-display mt-2 text-5xl md:text-6xl">{t.title}<span className="text-orange">.</span></h1>

        <Card tone="ink" className="mt-6"><p className="text-xl font-bold leading-snug md:text-2xl" lang="uk">{t.big}</p></Card>

        {/* signals: which part of speech the gap needs — the same every week, so it opens only on request */}
        <details className="group mt-6 rounded-2xl border border-line bg-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span>
              <span className="block text-sm font-black">Which form does the gap need?</span>
              <span className="block text-xs font-semibold text-muted" lang="uk">Як за сусідніми словами зрозуміти, чи потрібен іменник, прикметник, дієслово чи прислівник</span>
            </span>
            <span className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold group-open:hidden">Show</span>
            <span className="hidden shrink-0 rounded-full border border-line px-3 py-1 text-xs font-bold group-open:inline">Hide</span>
          </summary>
          <div className="grid gap-2 px-3 pb-3 md:grid-cols-4">
            {SIGNALS.map((s) => (
              <div key={s.pos} className="rounded-2xl border border-line bg-bg p-3">
                <PosChip p={s.pos} />
                <p className="mt-2 text-sm font-semibold" lang="uk">{s.text}</p>
                <p className="mt-1 text-xs italic text-muted">{s.example}</p>
              </div>
            ))}
          </div>
        </details>

        {t.cards.length > 0 && (
          <section className="mt-8 grid gap-4 md:grid-cols-2">
            {t.cards.map((c) => (
              <Card key={c.affix} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-xl bg-orange px-3 py-1 text-2xl font-black text-ink">{c.affix}</span>
                  {c.origin && <span className="rounded-full border border-line px-2.5 py-0.5 text-xs font-bold text-muted">{c.origin}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                  {c.from.map((p) => <PosChip key={p} p={p} />)}
                  <span className="text-xl text-orange">→</span>
                  <PosChip p={c.to} />
                </div>
                <p className="text-lg font-extrabold leading-snug" lang="uk"><HandUnderline>{c.meaning}</HandUnderline></p>
                <ul className="flex flex-col gap-1.5 text-lg">
                  {c.examples.map(([b, d]) => <li key={b + d}><InlineDiff base={b} target={d} /></li>)}
                </ul>
                {c.analogy && <div className="rounded-2xl bg-matcha-100 p-3 text-ink [&_b]:!text-orange-700"><Explain text={c.analogy} lead={false} /></div>}
                {c.note && <div className="rounded-2xl border border-line p-3 text-sm"><Explain text={c.note} lead={false} /></div>}
              </Card>
            ))}
          </section>
        )}

        {t.rules && (
          <section className="mt-8 flex flex-col gap-3">
            {t.rules.map((r) => (
              <Card key={r.head} className="flex flex-col gap-2">
                <div className="h-title text-xl">{r.head}</div>
                <Explain text={r.text} lead={false} />
                {r.examples.length > 0 && <div className="flex flex-wrap gap-x-6 gap-y-1 text-lg">{r.examples.map(([b, d]) => <InlineDiff key={b + d} base={b} target={d} />)}</div>}
              </Card>
            ))}
          </section>
        )}

        {t.traps && (
          <Card tone="orange" className="mt-8">
            <div className="text-xs font-bold uppercase tracking-wider">Traps</div>
            <ul className="mt-2 space-y-2">{t.traps.map((x) => <li key={x} className="font-semibold" lang="uk">• {x}</li>)}</ul>
          </Card>
        )}

        <div className="mt-8"><SelfMark topic={`wf:${group}`} /></div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/train/wf?group=${group}`} className="btn btn-primary">Practise · 8 gaps</Link>
          {FAMILIES[group] && <Link to={`/train/builder?group=${group}`} className="btn btn-ghost">Word builder</Link>}
        </div>
      </div>
    </Gate>
  )
}
