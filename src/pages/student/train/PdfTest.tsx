import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { OFFICIAL_TESTS, type OfficialTest } from '../../../content/officialTests'
import { OFFICIAL_KEYS, isRight, keyOf, packAnswers } from '../../../content/officialKeys'
import { PDF_MARK } from '../../../lib/mock'
import { saveAttempt } from '../../../lib/repo'
import { TASK_TYPES } from '../../../lib/taskTypes'
import { saveOwnResult } from '../../../lib/repo'
import { uid } from '../../../lib/db'
import { isoDay } from '../../../lib/dates'
import { BackLink } from '../../../ui/Back'
import { Card } from '../../../ui/kit'
import type { TestResult } from '../../../lib/types'

/* PDF test mode: the official SCIO test stays on scio.cz (link only). The app gives the exam conditions —
   a timer and an answer sheet — and then a self-check against the key: the student marks each answer
   right or wrong herself and says why it went wrong. That is where the learning happens. */

const L = ['A', 'B', 'C', 'D']
type Reason = 'vocab' | 'grammar' | 'misread' | 'guess' | 'time'
const REASONS: Record<Reason, string> = { vocab: 'не знала слово', grammar: 'граматика', misread: 'неуважно прочитала', guess: 'вгадувала', time: 'не вистачило часу' }

interface PdfState {
  id: string
  noListening: boolean
  startedAt: number | null
  endsAt: number | null
  answers: Record<number, string>
  step: 'intro' | 'test' | 'check'
  marks: Record<number, 'ok' | 'bad'>
  reasons: Record<number, Reason>
}

const KEY = (sid: string, id: string) => `scio.pdf.${sid}.${id}`
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`

function shape(t: OfficialTest) {
  const total = t.exam === 'en' ? 60 : t.id === 'gapsampletest' ? 25 : 54
  const minutes = t.exam === 'en' ? 60 : t.id === 'gapsampletest' ? 35 : 80
  // sections by question number (the sample GAP test has its own short layout: no sections)
  const sections = total === 25 ? [] : TASK_TYPES.filter((x) => x.exam === t.exam)
  return { total, minutes, sections }
}
const sectionOf = (sections: ReturnType<typeof shape>['sections'], n: number) => sections.find((x) => n >= x.range[0] && n <= x.range[1])

export default function PdfTest() {
  const { id = '' } = useParams()
  const t = OFFICIAL_TESTS.find((x) => x.id === id)
  if (!t) return <Card tone="line">Тест не знайдено. <Link to="/train" className="font-bold underline">Library</Link></Card>
  return <PdfTestInner t={t} />
}

function PdfTestInner({ t }: { t: OfficialTest }) {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const { total, minutes, sections } = shape(t)
  const [s, setS] = useState<PdfState>(() => {
    try { const x = JSON.parse(localStorage.getItem(KEY(sid, t.id)) ?? 'null') as PdfState | null; if (x) return x } catch { /* new */ }
    return { id: t.id, noListening: t.exam === 'en' && !t.audio, startedAt: null, endsAt: null, answers: {}, step: 'intro', marks: {}, reasons: {} }
  })
  const [now, setNow] = useState(Date.now())
  const [saving, setSaving] = useState(false)
  useEffect(() => { localStorage.setItem(KEY(sid, t.id), JSON.stringify(s)) }, [s, sid, t.id])
  useEffect(() => { if (s.step !== 'test') return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [s.step])

  const nums = useMemo(() => Array.from({ length: total }, (_, k) => k + 1).filter((n) => !(s.noListening && t.exam === 'en' && n <= 12)), [total, s.noListening, t.exam])
  const isWf = (n: number) => t.exam === 'en' && n >= 53
  const isPair = (n: number) => t.exam === 'gap' && total === 54 && n >= 7 && n <= 9
  const left = s.endsAt ? (s.endsAt - now) / 1000 : minutes * 60
  useEffect(() => { if (s.step === 'test' && left <= 0) setS((x) => ({ ...x, step: 'check' })) }, [left, s.step])

  const set = (n: number, v: string) => setS((x) => ({ ...x, answers: { ...x.answers, [n]: x.answers[n] === v ? '' : v } }))
  const answered = (n: number) => (s.answers[n] ?? '').trim() !== ''

  if (s.step === 'intro') {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <BackLink fallback="/train" />
        <div className="eyebrow mt-6">Official test · PDF mode</div>
        <h1 className="h-display mt-2 text-4xl md:text-5xl">{t.title}<span className="text-orange">.</span></h1>
        <ol className="mt-6 flex flex-col gap-3 text-sm" lang="uk">
          <li><b>1. Відкрий PDF</b> у новій вкладці (або роздрукуй).</li>
          <li><b>2. Натисни «Start»</b> — запуститься таймер на {minutes} хв, як на іспиті. Відповіді познач тут, у бланку.</li>
          <li><b>3. Після тесту</b> {OFFICIAL_KEYS[t.id] ? 'застосунок сам перевірить відповіді й покаже бал і помилки. «Готово» — і тест зараховано.' : 'перевір відповіді разом з учителькою і познач, де правильно, а де ні, і чому помилилася.'}</li>
        </ol>
        <div className="mt-5 rounded-2xl border border-orange bg-orange/10 p-4 text-sm" lang="uk">
          <b>Важливо:</b> це опублікована версія тесту, і SCIO вже позначив у ній правильні відповіді ({t.exam === 'en' ? 'варіанти — жирним шрифтом, у словотворі 53–60 слова вписані в речення' : 'правильний варіант обведено синім колом'}). Розв’язуй у бланку, не вдивляючись у позначки, — так ти побачиш свій реальний рівень. Ознайомитися з офіційним тестом — обов’язкова частина програми: він зараховується в план тижня, але не в середній бал пробних.
        </div>
        {t.exam === 'en' && (
          <label className="mt-5 flex items-start gap-3 rounded-2xl border border-line p-4 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[#FA841A]" checked={s.noListening} onChange={(e) => setS({ ...s, noListening: e.target.checked })} />
            <span lang="uk"><b>Без аудіювання (1–12).</b> {t.audio ? 'До цього тесту SCIO дає офіційний запис — краще роби з ним. Без аудіювання тест — 48 завдань і 45 хв.' : 'До цього тесту SCIO не публікує запис. Тест — 48 завдань, час — 45 хв. Аудіювання тренуй у застосунку.'}</span>
          </label>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={t.url} target="_blank" rel="noreferrer" className="btn btn-ghost">Open PDF ↗</a>
          {t.audio && !s.noListening && <a href={t.audio} target="_blank" rel="noreferrer" className="btn btn-ghost">Audio (1–12) ↗</a>}
          <button className="btn btn-primary" onClick={() => { const n0 = Date.now(); const m = t.exam === 'en' && s.noListening ? 45 : minutes; setS({ ...s, step: 'test', startedAt: n0, endsAt: n0 + m * 60_000 }) }}>Start the timer</button>
        </div>
        <p className="mt-4 text-xs text-muted" lang="uk">Тест SCIO відкривається на сайті scio.cz — у застосунку лише бланк і таймер.</p>
      </div>
    )
  }

  if (s.step === 'test') {
    return (
      <div className="mx-auto max-w-4xl py-2">
        <div className="top-bar sticky top-0 z-10 -mx-5 flex items-center gap-3 border-b border-line bg-bg/95 px-5 py-3 backdrop-blur md:mx-0 md:px-0">
          <button onClick={() => nav('/train')} className="grid h-10 w-10 place-items-center rounded-full border border-line" title="Pause (the timer keeps running)">✕</button>
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{t.title} · answer sheet</div><div className="text-xs text-muted">{nums.filter(answered).length}/{nums.length} answered</div></div>
          <a href={t.url} target="_blank" rel="noreferrer" className="hidden text-sm font-bold underline sm:inline">PDF ↗</a>
          {t.audio && !s.noListening && <a href={t.audio} target="_blank" rel="noreferrer" className="hidden text-sm font-bold underline sm:inline">Audio ↗</a>}
          <div className={`h-title rounded-xl px-3 py-1.5 text-xl tabular-nums ${left <= 300 ? 'bg-orange text-ink' : 'bg-fg text-bg'}`}>{fmt(left)}</div>
          <button className="btn btn-dark !min-h-10 text-sm" onClick={() => setS({ ...s, step: 'check' })}>Finish</button>
        </div>
        <div className="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {nums.map((n) => (
            <div key={n} className="flex items-center gap-3">
              <span className="w-8 text-right font-black tabular-nums">{n}</span>
              {isWf(n)
                ? <input className="field !min-h-10 flex-1" value={s.answers[n] ?? ''} onChange={(e) => setS({ ...s, answers: { ...s.answers, [n]: e.target.value } })} placeholder="word" />
                : <div className="flex gap-1.5">
                    {L.map((l) => <button key={l} onClick={() => (isPair(n) ? setS({ ...s, answers: { ...s.answers, [n]: l + (s.answers[n]?.[1] ?? ' ') } }) : set(n, l))} className={`h-10 w-10 rounded-xl text-sm font-black ${(s.answers[n] ?? '')[0] === l ? 'bg-orange text-ink' : 'border border-line'}`}>{l}</button>)}
                    {isPair(n) && <span className="mx-1 self-center text-muted">+</span>}
                    {isPair(n) && ['E', 'F', 'G', 'H'].map((l) => <button key={l} onClick={() => setS({ ...s, answers: { ...s.answers, [n]: (s.answers[n]?.[0] ?? ' ') + l } })} className={`h-10 w-10 rounded-xl text-sm font-black ${(s.answers[n] ?? '')[1] === l ? 'bg-orange text-ink' : 'border border-line'}`}>{l}</button>)}
                  </div>}
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── self-check ──
  const answeredNums = nums.filter(answered)
  // with a key the app checks itself; without one she marks each answer
  const hasKey = !!OFFICIAL_KEYS[t.id]
  const mark = (n: number): 'ok' | 'bad' | undefined => (hasKey ? (isRight(t.id, n, s.answers[n] ?? '') ? 'ok' : 'bad') : s.marks[n])
  const pending = answeredNums.filter((n) => !mark(n))
  const correct = answeredNums.filter((n) => mark(n) === 'ok').length
  const wrongNums = answeredNums.filter((n) => mark(n) === 'bad')
  const skipped = nums.length - answeredNums.length
  const penalised = wrongNums.filter((n) => !isWf(n)).length
  const score = correct - penalised / 3
  // official PDF: a mark “done” (synced: the teacher sees it, the week counts it) with the score and the time spent
  const done = async () => {
    setSaving(true)
    try {
      const min = s.startedAt ? Math.min(90, Math.round((Date.now() - s.startedAt) / 60_000)) : 0
      await saveAttempt(sid, { item_id: PDF_MARK + t.id, answer: `${Math.round(score * 10) / 10}/${nums.length} · ✓${correct} ✗${wrongNums.length} · ${packAnswers(nums, s.answers)}`, correct: true, time_ms: min * 60_000, context: 'mock' })
      localStorage.removeItem(KEY(sid, t.id))
      nav('/', { replace: true })
    } finally { setSaving(false) }
  }
  const save = async () => {
    setSaving(true)
    try {
      const by: Record<string, [number, number, number]> = {}
      for (const n of nums) {
        const sec = sectionOf(sections, n); if (!sec) continue
        const r = (by[sec.id] ??= [0, 0, 0])
        if (!answered(n)) r[2]++; else if (mark(n) === 'ok') r[0]++; else r[1]++
      }
      const rc: Partial<Record<Reason, number>> = {}
      for (const n of wrongNums) { const r = s.reasons[n]; if (r) rc[r] = (rc[r] ?? 0) + 1 }
      const why = Object.entries(rc).map(([k, v]) => `${REASONS[k as Reason]} ${v}`).join(', ')
      const row: TestResult = {
        id: uid(), student_id: sid, exam: t.exam, kind: 'mock', date: isoDay(), correct, wrong: wrongNums.length, skipped,
        wf_filled: t.exam === 'en' ? nums.filter((n) => isWf(n) && answered(n)).length : null, score: Math.round(score * 100) / 100, percentile: null,
        by_section: Object.keys(by).length ? by : null,
        note: `PDF · ${t.title}${s.noListening && t.exam === 'en' ? ' · без аудіювання (з 48)' : ''} · ${t.id}${wrongNums.length ? ` · помилки: ${wrongNums.join(', ')}` : ''}${why ? ` · чому: ${why}` : ''}${hasKey ? ` · ${packAnswers(nums, s.answers)}` : ''}`,
        updated_at: '', deleted: false,
      }
      await saveOwnResult(row)
      localStorage.removeItem(KEY(sid, t.id))
      nav('/', { replace: true })
    } finally { setSaving(false) }
  }
  return (
    <div className="mx-auto max-w-3xl py-4">
      <div className="eyebrow">Self-check · {t.title}</div>
      <h1 className="h-display mt-2 text-4xl">{hasKey ? 'Your result' : 'Check with the key'}<span className="text-orange">.</span></h1>
      <p className="mt-2 text-sm" lang="uk">{hasKey
        ? 'Застосунок перевірив відповіді за ключем SCIO. Для помилок вибери, чому так сталося, — це найкорисніша частина. Натисни «Готово» — тест зарахується в план тижня, а вчителька побачить твій результат. У середній бал пробних офіційні PDF не йдуть, бо відповіді в них видно.'
        : 'Перевір відповіді з учителькою і познач кожну. Для помилок вибери, чому так сталося, — це найкорисніша частина. Пропуски рахуються самі.'}</p>
      <a href={t.url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-bold underline">Open PDF ↗</a>
      <ul className="mt-5 divide-y divide-line">
        {answeredNums.map((n) => (
          <li key={n} className="flex flex-wrap items-center gap-3 py-2.5">
            <span className="w-8 text-right font-black tabular-nums">{n}</span>
            <span className="min-w-10 rounded-lg bg-card px-2 py-1 text-center font-black">{s.answers[n].trim() || '—'}</span>
            {hasKey ? (
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${mark(n) === 'ok' ? 'bg-matcha text-ink' : 'bg-orange text-ink'}`}>{mark(n) === 'ok' ? '✓' : `✗ → ${keyOf(t.id, n)}`}</span>
            ) : <div className="flex gap-1.5">
              <button onClick={() => setS({ ...s, marks: { ...s.marks, [n]: 'ok' } })} className={`rounded-full px-3 py-1 text-sm font-bold ${s.marks[n] === 'ok' ? 'bg-matcha text-ink' : 'border border-line'}`}>✓ right</button>
              <button onClick={() => setS({ ...s, marks: { ...s.marks, [n]: 'bad' } })} className={`rounded-full px-3 py-1 text-sm font-bold ${s.marks[n] === 'bad' ? 'bg-orange text-ink' : 'border border-line'}`}>✗ wrong</button>
            </div>}
            {mark(n) === 'bad' && (
              <div className="flex w-full flex-wrap gap-1.5 pl-11 sm:w-auto sm:pl-0" lang="uk">
                {(Object.keys(REASONS) as Reason[]).map((r) => <button key={r} onClick={() => setS({ ...s, reasons: { ...s.reasons, [n]: r } })} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${s.reasons[n] === r ? 'bg-fg text-bg' : 'border border-line'}`}>{REASONS[r]}</button>)}
              </div>
            )}
          </li>
        ))}
      </ul>
      {answeredNums.length === 0 && <p className="text-sm text-muted">Немає відповідей у бланку.</p>}
      {hasKey && skipped > 0 && <p className="mt-3 text-sm" lang="uk"><b>Пропущені:</b> {nums.filter((n) => !answered(n)).map((n) => `${n} → ${keyOf(t.id, n)}`).join(' · ')}</p>}
      <Card className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="text-sm"><b className="h-display text-3xl">{(Math.round(score * 10) / 10).toString().replace('.', ',')}</b> / {nums.length} · ✓ {correct} · ✗ {wrongNums.length} · пропуск {skipped}{pending.length ? <span className="text-accent"> · ще не позначено: {pending.length}</span> : ''}</div>
        {hasKey ? (
          // official PDFs have the answers marked: the score is for her only, nothing goes to the average
          <div className="flex flex-wrap gap-2">
            {answeredNums.length === 0 && <button className="btn btn-ghost" onClick={() => { localStorage.removeItem(KEY(sid, t.id)); nav('/', { replace: true }) }}>Вийти</button>}
            <button className="btn btn-primary" disabled={answeredNums.length === 0 || saving} onClick={() => void done()}>{saving ? '…' : 'Готово ✓'}</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-ghost" onClick={() => { if (confirm('Вийти без результату? Бланк очиститься, нічого не зарахується.')) { localStorage.removeItem(KEY(sid, t.id)); nav('/', { replace: true }) } }}>Вийти без результату</button>
            <button className="btn btn-primary" disabled={answeredNums.length === 0 || pending.length > 0 || saving} onClick={() => void save()}>{saving ? '…' : 'Save result'}</button>
          </div>
        )}
      </Card>
      {!hasKey && answeredNums.length === 0 && <p className="mt-2 text-xs text-muted" lang="uk">Порожній бланк не зберігається: якщо PDF не відкрився або тест не вдався — просто вийди, на бали це не вплине.</p>}
    </div>
  )
}
