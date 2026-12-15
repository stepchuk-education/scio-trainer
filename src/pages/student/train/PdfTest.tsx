import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { OFFICIAL_TESTS, type OfficialTest } from '../../../content/officialTests'
import { keyOf } from '../../../content/officialKeys'
import { PDF_MARK } from '../../../lib/mock'
import { saveAttempt } from '../../../lib/repo'
import { TASK_TYPES } from '../../../lib/taskTypes'
import { useMediaQuery } from '../../../lib/hooks'
import { BackLink } from '../../../ui/Back'
import { Card } from '../../../ui/kit'

/* An official SCIO test (PDF + audio) is a study board, not a test for a score: SCIO publishes these tests
   with the right answers already marked, so the student gets to know the real format (checklist) and
   honestly marks where she would have gone wrong (self-analysis). The files stay on SCIO's server — linked,
   embedded on a computer, never copied. Two statuses close the week's task: “seen” and “worked through”. */

export type PdfStatus = 'seen' | 'worked'
type Mark = 'right' | 'miss' | 'doubt'
type Reason = 'vocab' | 'grammar' | 'misread' | 'trap' | 'time'
const REASONS: Record<Reason, string> = { vocab: 'слово', grammar: 'граматика', misread: 'неуважність', trap: 'пастка', time: 'не встиг(ла) б' }

interface Study {
  step: 'intro' | 'board'
  checks: Record<string, boolean>
  marks: Record<number, Mark>
  reasons: Record<number, Reason>
  note: string
  reviewed?: boolean
  startedAt: number | null
  /** optional exam timer: when it ends (null = not started) */
  timerEnds?: number | null
}

/** What is worth doing with a real test whose answers are visible: the most useful things first. */
const CHECKS: Record<'en' | 'gap', Array<{ id: string; t: string }>> = {
  en: [
    { id: 'pdf', t: 'Відкрий PDF і прочитай інструкції до кожної частини — на іспиті вони такі самі' },
    { id: 'audio', t: 'Прослухай аудіо 1–12, дивлячись у завдання: темп, акценти, коли звучить відповідь' },
    { id: 'text', t: 'Прочитай повністю довгий текст 13–23 і знайди в ньому рядок, що доводить кожну відповідь' },
    { id: 'wf', t: 'Подивись словотвір 53–60: яке слово дано і яке вписано у відповідь' },
  ],
  gap: [
    { id: 'pdf', t: 'Відкрий PDF і прочитай інструкції до кожного типу завдань — на іспиті вони такі самі' },
    { id: 'verbal', t: 'Verbal 1–26: розбери по одному завданню кожного типу — чому правильна саме ця відповідь' },
    { id: 'analytic', t: 'Analytical 27–54: розбери графік, порівняння і логічну задачу' },
    { id: 'pace', t: 'Оціни темп: 80 хв на 54 завдання — це ≈ 1,5 хв на одне' },
  ],
}

const KEY = (sid: string, id: string) => `scio.pdfStudy.${sid}.${id}`
const fresh = (): Study => ({ step: 'intro', checks: {}, marks: {}, reasons: {}, note: '', reviewed: false, startedAt: null })

/** The saved mark of a study: JSON in the attempt's answer (older ones were a plain score line). */
export interface PdfStudy { s: PdfStatus; c: string[]; m: Record<number, 'r' | 'm' | 'd'>; r: Record<number, Reason>; note: string }
export function readPdfStudy(answer: string): PdfStudy | null {
  try { const x = JSON.parse(answer) as PdfStudy; return x && x.s ? x : null } catch { return null }
}
export const REASON_LABELS = REASONS

export default function PdfTest() {
  const { id = '' } = useParams()
  const t = OFFICIAL_TESTS.find((x) => x.id === id)
  if (!t) return <Card tone="line">Тест не знайдено. <Link to="/train" className="font-bold underline">Library</Link></Card>
  return <StudyBoard t={t} />
}

function StudyBoard({ t }: { t: OfficialTest }) {
  const { profile } = useSession()
  const sid = profile!.id
  const nav = useNavigate()
  const wide = useMediaQuery('(min-width: 1024px)')
  const [s, setS] = useState<Study>(() => { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY(sid, t.id)) ?? 'null') } } catch { return fresh() } })
  const [tab, setTab] = useState<1 | 2>(1)
  const [saving, setSaving] = useState(false)
  useEffect(() => { localStorage.setItem(KEY(sid, t.id), JSON.stringify(s)) }, [s, sid, t.id])

  const checks = CHECKS[t.exam]
  const total = t.exam === 'en' ? 60 : 54
  const sections = useMemo(() => TASK_TYPES.filter((x) => x.exam === t.exam), [t.exam])
  const allChecked = checks.every((c) => s.checks[c.id])
  const markedN = Object.keys(s.marks).length
  const allMarked = markedN >= total
  const status: PdfStatus | null = allChecked && allMarked ? 'worked' : Object.values(s.checks).some(Boolean) || s.note.trim() || Object.keys(s.marks).length ? 'seen' : null
  const miss = Object.entries(s.marks).filter(([, v]) => v === 'miss').map(([n]) => Number(n))
  const doubt = Object.entries(s.marks).filter(([, v]) => v === 'doubt').map(([n]) => Number(n))
  const right = Object.values(s.marks).filter((v) => v === 'right').length
  // the optional timer (60 min English, 80 min GAP), like on the exam
  const minutes = t.exam === 'en' ? 60 : 80
  const [now, setNow] = useState(Date.now())
  useEffect(() => { if (!s.timerEnds) return; const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i) }, [s.timerEnds])
  const left = s.timerEnds ? Math.max(0, Math.round((s.timerEnds - now) / 1000)) : null
  const bySection = sections.map((x) => ({ x, n: miss.filter((n) => n >= x.range[0] && n <= x.range[1]).length })).filter((y) => y.n).sort((a, b) => b.n - a.n)

  const cycle = (n: number) => setS((x) => {
    const cur = x.marks[n]
    const marks = { ...x.marks }
    if (!cur) marks[n] = 'right'; else if (cur === 'right') marks[n] = 'miss'; else if (cur === 'miss') marks[n] = 'doubt'; else delete marks[n]
    return { ...x, marks }
  })

  const save = async () => {
    if (!status) return
    setSaving(true)
    try {
      const min = s.startedAt ? Math.min(90, Math.round((Date.now() - s.startedAt) / 60_000)) : 0
      const m: PdfStudy['m'] = {}
      for (const [n, v] of Object.entries(s.marks)) m[Number(n)] = v === 'right' ? 'r' : v === 'miss' ? 'm' : 'd'
      const study: PdfStudy = { s: status, c: checks.filter((c) => s.checks[c.id]).map((c) => c.id), m, r: s.reasons, note: s.note.trim() }
      await saveAttempt(sid, { item_id: PDF_MARK + t.id, answer: JSON.stringify(study), correct: true, time_ms: min * 60_000, context: 'mock' })
      nav('/', { replace: true })
    } finally { setSaving(false) }
  }

  /* ───────── intro: why, what, how ───────── */
  if (s.step === 'intro') {
    return (
      <div className="mx-auto max-w-2xl py-4" lang="uk">
        <BackLink fallback="/train" />
        <div className="eyebrow mt-6">Official SCIO test · обов’язково ознайомитися</div>
        <h1 className="h-display mt-2 text-4xl md:text-5xl">{t.title}<span className="text-orange">.</span></h1>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {[
            ['🎯', 'Справжній іспит', 'Офіційний тест від самої SCIO: ті самі інструкції, порядок частин і бланк, що будуть на твоєму тесті.'],
            ['🎧', t.audio ? 'Справжнє аудіо' : 'Справжній темп', t.audio ? 'Запис з реального іспиту: темп, акценти, паузи. Почути заздалегідь — менше стресу на тесті.' : '54 завдання за 80 хвилин: відчуй, скільки часу йде на одне.'],
            ['🔎', 'Де ти втратив(ла) б бали', '10 хвилин чесного самоаналізу покажуть слабкі місця — і що тренувати далі.'],
          ].map(([i, h, p]) => (
            <div key={h} className="rounded-2xl border border-line bg-card p-4"><div className="text-2xl">{i}</div><div className="mt-1 font-black">{h}</div><p className="mt-1 text-xs font-semibold text-muted">{p}</p></div>
          ))}
        </div>

        <div className="mt-4 rounded-2xl border border-orange bg-orange/10 p-4 text-sm">
          <b>Важливо:</b> SCIO публікує цей тест уже з позначеними відповідями ({t.exam === 'en' ? 'правильний варіант — жирним, у 53–60 слова вписані в речення' : 'правильний варіант обведено синім колом'}). Тому тут ми не розв’язуємо на бал, а <b>розбираємо</b>: це самоконтроль і знайомство з форматом, у середній бал пробних не йде.
        </div>

        <div className="mt-4 rounded-2xl bg-matcha-100 p-4 text-sm text-ink">
          <div className="font-black">Що зробити · ≈ 30–40 хв</div>
          <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 font-semibold">
            <li>Відкрий PDF{t.audio ? ' і аудіо' : ''} — вони поруч на дошці.</li>
            <li>Пройди короткий чек-лист.</li>
            <li>У бланку самоаналізу пройди кожне питання: <b>✓</b> — точно правильно, <b>✗</b> — помилився(лася) б, <b>?</b> — сумнів.</li>
            <li>Таймер — за бажанням: {t.exam === 'en' ? 60 : 80} хв, як на іспиті.</li>
            <li>За бажанням — нотатка викладачу: що здивувало, що незрозуміло.</li>
          </ol>
          <p className="mt-2 text-xs font-semibold">Завдання тижня закривають обидва статуси: <b>Ознайомлено</b> — відкрито й переглянуто; <b>Опрацьовано</b> — весь чек-лист + позначка в кожному питанні. Другий дає набагато більше.</p>
        </div>

        <button className="btn btn-primary mt-6" onClick={() => setS({ ...s, step: 'board', startedAt: s.startedAt ?? Date.now() })}>Почати →</button>
        <p className="mt-4 text-xs text-muted">Файли — з офіційного сервера SCIO, їх публікує scio.sk для вступників у Словаччині. У застосунку їх не копіюємо.</p>
      </div>
    )
  }

  /* ───────── the board ───────── */
  const Files = (
    <div className="flex flex-col gap-2">
      {t.audio && (
        <div className="rounded-2xl border border-line bg-card p-3">
          <div className="text-[11px] font-black uppercase tracking-wider text-muted">Аудіо · Listening 1–12</div>
          <audio controls preload="none" src={t.audio} className="mt-2 w-full" />
        </div>
      )}
      {!wide && <a href={t.url} target="_blank" rel="noreferrer" className="btn btn-ghost self-start">Відкрити PDF ↗</a>}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-card p-3">
        <span className="text-[11px] font-black uppercase tracking-wider text-muted">Таймер · за бажанням</span>
        {left == null
          ? <button className="btn btn-ghost !min-h-9 text-sm" onClick={() => setS({ ...s, timerEnds: Date.now() + minutes * 60_000 })}>▶ {minutes} хв</button>
          : <>
              <span className={`h-title rounded-xl px-3 py-1 text-lg tabular-nums ${left <= 300 ? 'bg-orange text-ink' : 'bg-fg text-bg'}`}>{left === 0 ? 'Час вийшов' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</span>
              <button className="text-xs font-bold underline" onClick={() => setS({ ...s, timerEnds: null })}>скинути</button>
            </>}
      </div>
    </div>
  )
  const Checklist = (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-baseline justify-between"><div className="font-black">Чек-лист</div><span className="text-xs font-bold text-muted tabular-nums">{checks.filter((c) => s.checks[c.id]).length}/{checks.length}</span></div>
      <ul className="mt-2 flex flex-col gap-2">
        {checks.map((c) => (
          <li key={c.id}>
            <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#FA841A]" checked={!!s.checks[c.id]} onChange={(e) => setS({ ...s, checks: { ...s.checks, [c.id]: e.target.checked } })} />
              <span className={s.checks[c.id] ? 'text-muted line-through decoration-matcha decoration-2' : ''}>{c.t}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
  const Analysis = (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="font-black">Бланк самоаналізу</div>
      <p className="mt-1 text-xs font-semibold text-muted">Йди по тесту й чесно питай себе: «Я б тут відповів(ла) правильно?» Позначки по черзі: 1 раз — <b className="text-[#6b7a2a] dark:text-matcha">✓ точно правильно</b>, 2 — <b className="text-accent">✗ помилка</b>, 3 — <b>? сумнів</b>, 4 — зняти. Під номером — відповідь з ключа (у словотворі — дивись у PDF).</p>
      <div className="mt-3 flex flex-col gap-3">
        {sections.map((x) => (
          <div key={x.id}>
            <div className="text-[11px] font-black uppercase tracking-wider text-muted">{x.ua}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {Array.from({ length: x.range[1] - x.range[0] + 1 }, (_, k) => x.range[0] + k).filter((n) => n <= total).map((n) => {
                const mk = s.marks[n]
                return (
                  <button key={n} onClick={() => cycle(n)} aria-label={`Питання ${n}`}
                    className={`flex h-11 w-10 flex-col items-center justify-center rounded-lg text-xs font-black leading-none tabular-nums transition ${mk === 'right' ? 'bg-matcha text-ink' : mk === 'miss' ? 'bg-orange text-ink' : mk === 'doubt' ? 'bg-orange-100 text-ink' : 'border border-line'}`}>
                    <span>{mk === 'right' ? '✓' : mk === 'miss' ? '✗' : mk === 'doubt' ? '?' : n}</span>
                    <span className="mt-0.5 text-[9px] font-bold opacity-60">{mk ? n : (keyOf(t.id, n) ?? '').length <= 2 ? keyOf(t.id, n) : ''}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      {miss.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-xs font-bold">Чому помилка? (за бажанням)</summary>
          <ul className="mt-2 flex flex-col gap-1.5">
            {miss.sort((a, b) => a - b).map((n) => (
              <li key={n} className="flex flex-wrap items-center gap-1.5"><span className="w-7 text-right text-xs font-black tabular-nums">{n}</span>
                {(Object.keys(REASONS) as Reason[]).map((r) => <button key={r} onClick={() => setS({ ...s, reasons: { ...s.reasons, [n]: r } })} className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.reasons[n] === r ? 'bg-fg text-bg' : 'border border-line'}`}>{REASONS[r]}</button>)}
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="mt-4 rounded-xl bg-grey-200/50 p-3 text-sm font-bold dark:bg-ink-800">
        Позначено <span className="tabular-nums">{markedN}/{total}</span> · ✓ {right} · ✗ {miss.length} · ? {doubt.length}
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-900"><div className={`h-full rounded-full ${allMarked ? 'bg-matcha' : 'bg-orange'}`} style={{ width: `${Math.min(100, (markedN / total) * 100)}%` }} /></div>
      </div>
    </div>
  )
  const Finish = (
    <div className="rounded-2xl border border-line bg-card p-4">
      <label className="flex flex-col gap-1 text-sm font-black">Нотатка викладачу <span className="text-xs font-semibold text-muted">за бажанням: що здивувало, що незрозуміло, про що поговорити на занятті</span>
        <textarea className="field mt-1 min-h-20" value={s.note} onChange={(e) => setS({ ...s, note: e.target.value })} />
      </label>
      {(miss.length > 0 || doubt.length > 0) && (
        <p className="mt-3 text-sm font-semibold">Помилка: <b>{miss.length}</b> · сумнів: <b>{doubt.length}</b>{bySection[0] ? <> · найбільше — <b>{bySection[0].x.ua}</b>. Це варто тренувати в Library.</> : null}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={!status || saving} onClick={() => void save()}>{saving ? '…' : status === 'worked' ? 'Опрацьовано ✓' : 'Ознайомлено ✓'}</button>
        <span className="text-xs font-semibold text-muted">{status === 'worked' ? 'Чек-лист і самоаналіз готові — найкращий результат.' : `Для «Опрацьовано»: увесь чек-лист + позначка в кожному з ${total} питань.`}</span>
      </div>
    </div>
  )

  return (
    <div className="mx-auto max-w-7xl py-2" lang="uk">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <BackLink fallback="/train" />
        <button className="text-xs font-bold underline" onClick={() => setS({ ...s, step: 'intro' })}>Що тут робити?</button>
      </div>
      <h1 className="h-title mt-3 text-2xl">{t.title} <span className="text-base font-semibold text-muted">· дошка розбору</span></h1>
      {wide ? (
        // computer: the PDF and the board on one screen
        <div className="mt-4 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-muted"><span>Офіційний PDF SCIO</span><a href={t.url} target="_blank" rel="noreferrer" className="font-bold underline">Відкрити в окремій вкладці ↗</a></div>
            <iframe title={t.title} src={t.url} className="h-[calc(100dvh-11rem)] w-full rounded-2xl border border-line bg-white" />
          </div>
          <div className="flex max-h-[calc(100dvh-9rem)] flex-col gap-3 overflow-y-auto pr-1">
            {Files}{Checklist}{Analysis}{Finish}
          </div>
        </div>
      ) : (
        // phone: two steps
        <>
          <div className="mt-3 inline-flex rounded-full border border-line p-1 text-sm font-bold">
            {([[1, '1 · Ознайомлення'], [2, '2 · Самоаналіз']] as const).map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 ${tab === k ? 'bg-fg text-bg' : ''}`}>{l}</button>)}
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {tab === 1 ? <>{Files}{Checklist}<button className="btn btn-dark self-start" onClick={() => setTab(2)}>Далі: самоаналіз →</button></> : <>{Analysis}{Finish}</>}
          </div>
        </>
      )}
    </div>
  )
}
