import { useState } from 'react'
import { useSession } from '../app/session'
import { OFFICIAL_TESTS } from '../content/officialTests'
import { uid } from '../lib/db'
import { isoDay } from '../lib/dates'
import { saveOwnResult } from '../lib/repo'

/** The student enters the result of an official PDF test she did on paper. */
export default function AddResult({ testId, className = '' }: { testId?: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(true) }} className={className || 'btn btn-ghost !min-h-9 text-xs'}>+ Enter my result</button>
      {open && <Form testId={testId} onClose={() => setOpen(false)} />}
    </>
  )
}

function Form({ testId, onClose }: { testId?: string; onClose: () => void }) {
  const { profile } = useSession()
  const REAL = [{ id: 'real-en', exam: 'en' as const, title: 'Real SCIO attempt · English', url: '', week: 0 }, { id: 'real-gap', exam: 'gap' as const, title: 'Real SCIO attempt · GAP', url: '', week: 0 }]
  // official PDFs are not entered here: their answers are visible in the PDF, so they do not count in the average
  const tests = REAL as Array<(typeof REAL)[number] | (typeof OFFICIAL_TESTS)[number]>
  const [id, setId] = useState(testId && tests.some((t) => t.id === testId) ? testId : tests[0].id)
  const t = tests.find((x) => x.id === id)!
  const real = id.startsWith('real-')
  const [pct, setPct] = useState('')
  const [f, setF] = useState({ date: isoDay(), correct: '', wrong: '', skipped: '', wfWrong: '' })
  const [busy, setBusy] = useState(false)
  const n = (x: string) => Math.max(0, Number(x) || 0)
  const total = t.exam === 'en' ? 60 : t.id === 'gapsampletest' ? 25 : 54
  const sum = n(f.correct) + n(f.wrong) + n(f.skipped)
  const score = n(f.correct) - Math.max(0, n(f.wrong) - (t.exam === 'en' ? n(f.wfWrong) : 0)) / 3
  const ok = f.correct !== '' && sum <= total
  const save = async () => {
    if (!ok || !profile) return
    setBusy(true)
    try {
      await saveOwnResult({ id: uid(), student_id: profile.id, exam: t.exam, kind: real ? 'real' : 'mock', date: f.date, correct: n(f.correct), wrong: n(f.wrong), skipped: n(f.skipped), wf_filled: null, score: Math.round(score * 100) / 100, percentile: real && pct !== '' ? n(pct) : null, by_section: null, note: real ? 'real attempt · entered by the student' : `PDF · ${t.title} · ${t.id}`, updated_at: '', deleted: false })
      onClose()
    } finally { setBusy(false) }
  }
  const field = (k: keyof typeof f, label: string, type = 'number') => (
    <label className="flex flex-col gap-1 text-sm font-semibold">{label}<input className="field" type={type} min={0} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
  )
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 p-3 text-fg backdrop-blur-md md:items-center" onClick={(e) => { e.stopPropagation(); onClose() }}>
      <div className="pop w-full max-w-md overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
        <div className="flex items-center justify-between bg-fg px-5 py-3 text-bg"><div className="h-title text-xl">My test result</div><button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-bg/15">✕</button></div>
        <div className="flex flex-col gap-3 px-5 py-4">
          <label className="flex flex-col gap-1 text-sm font-semibold">Test
            <select className="field" value={id} onChange={(e) => setId(e.target.value)}>{tests.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {field('date', 'Date', 'date')}
            {field('correct', 'Correct ✓')}
            {field('wrong', 'Wrong ✗')}
            {field('skipped', 'Skipped')}
            {t.exam === 'en' && field('wfWrong', 'of the wrong: in 53–60')}
            {real && <label className="flex flex-col gap-1 text-sm font-semibold">Percentile (optional)<input className="field" type="number" min={0} max={100} value={pct} onChange={(e) => setPct(e.target.value)} /></label>}
          </div>
          <p className="text-xs text-muted" lang="uk">{real ? 'Перепиши з протоколу SCIO.' : 'Порахуй за ключем у PDF.'} {sum > total ? <b className="text-accent">Разом більше, ніж {total} завдань — перевір.</b> : <>Бал SCIO: <b className="text-fg">{(Math.round(score * 10) / 10).toString().replace('.', ',')}</b> / {total} (+1 / −⅓ / 0{t.exam === 'en' ? ', у 53–60 без штрафу' : ''}).</>}</p>
          <button className="btn btn-primary self-start" disabled={!ok || busy} onClick={() => void save()}>{busy ? '…' : 'Save result'}</button>
        </div>
      </div>
    </div>
  )
}
