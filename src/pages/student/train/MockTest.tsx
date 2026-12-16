import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { isTagged } from '../../../lib/info'
import { BackLink } from '../../../ui/Back'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAttempts, useSettings } from '../../../lib/hooks'
import { mockQuestions, nextMock, isAnswered, isCorrect, qItem, scoreMock, MOCK_META, type Answer, type MockQ, type MockState } from '../../../lib/mock'
import { LETTERS, type McqItem } from '../../../lib/items'
import type { WfItem } from '../../../content/wordFormation'
import { TASK_TYPES, EXAM_META, type Exam } from '../../../lib/taskTypes'
import { saveAttempt } from '../../../lib/repo'
import { WW_PROGRESS } from '../../../lib/weekScore'
import { write } from '../../../lib/sync'
import { uid, nowTs } from '../../../lib/db'
import { isoDay } from '../../../lib/dates'
import { round2 } from '../../../lib/scoring'
import { Card, Ua } from '../../../ui/kit'
import { ChartView, GridScratch } from './GapVisuals'
import { PassageText, renderStem } from './McqDrill'
import { Gate } from '../../../ui/Gate'
import { useAccess } from '../../../lib/hooks'
import type { TestResult } from '../../../lib/types'

const KEY = (sid: string, exam: Exam) => `scio.mock.${sid}.${exam}`
const LETTERS2 = ['E', 'F', 'G', 'H']
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`

/** The in-app GAP mock (the sealed set) opens with week 5 — GAP mock 2 in the program.
 *  The in-app English mock (the sealed set, recorded by the teacher) opens with week 2 — English mock 1. */
export default function MockTest() {
  const { exam = 'en' } = useParams() as { exam: Exam }
  return <Gate week={exam === 'gap' ? 5 : 2}><MockTestInner /></Gate>
}

function MockTestInner() {
  const { exam = 'en' } = useParams() as { exam: Exam }
  const { profile } = useSession()
  const sid = profile!.id
  const attempts = useAttempts(sid)
  const acc = useAccess(sid, profile!.role === 'teacher')
  const [state, setState] = useState<MockState | null>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY(sid, exam)) ?? 'null') as MockState | null; return s && !s.finished ? s : null } catch { return null }
  })
  const [result, setResult] = useState<MockState | null>(null)
  // one test is saved once, whatever path hands it in (time up, the button, the time-up screen)
  const saved = useRef<number | null>(null)
  const saveOnce = async (f: MockState) => { if (saved.current === f.startedAt) return; saved.current = f.startedAt; await saveMock(sid, f) }
  // time ran out while the test was not on screen (app closed, phone locked) or with no answers at all: she decides
  const [timeUp, setTimeUp] = useState(false)
  const [empty, setEmpty] = useState(false)

  useEffect(() => { if (state) localStorage.setItem(KEY(sid, exam), JSON.stringify(state)) }, [state, sid, exam])
  // a small synced marker “started, N of M answered” (at most once a minute): the reminders know about an unfinished test
  const lastMark = useRef(0)
  useEffect(() => {
    if (!state || profile!.role === 'teacher' || Date.now() - lastMark.current < 60_000) return
    lastMark.current = Date.now()
    const done = state.qs.filter((q) => isAnswered(q, state.answers[q.n])).length
    void saveAttempt(sid, { item_id: `${WW_PROGRESS}mock:${exam}`, answer: `${done}/${state.qs.length}`, correct: false, skipped: true, eliminated: null, time_ms: 0, context: 'mock' })
  }, [state, sid, exam, profile])

  if (result) return <Results s={result} />
  if (empty) return <EmptyMock onBack={() => setEmpty(false)} />
  if (state && timeUp) {
    const answered = state.qs.filter((q) => isAnswered(q, state.answers[q.n])).length
    return <TimeUp answered={answered} total={state.qs.length}
      restart={() => { const now = Date.now(); setTimeUp(false); setState({ ...state, answers: {}, crossed: {}, crossed2: {}, flags: [], plays: {}, startedAt: now, endsAt: now + MOCK_META[exam].minutes * 60_000, seenAt: now }) }}
      finish={async () => { const final = { ...state, finished: true }; localStorage.removeItem(KEY(sid, exam)); await saveOnce(final); setTimeUp(false); setResult(final) }} />
  }
  if (!state) {
    const nm = nextMock(exam, attempts ?? [], acc.isOpen)
    return <Intro exam={exam} ready={!!attempts} next={nm} onStart={() => {
      if (!nm.set) return
      const qs = mockQuestions(nm.set)
      const now = Date.now()
      setState({ exam, qs, answers: {}, crossed: {}, crossed2: {}, flags: [], plays: {}, startedAt: now, endsAt: now + MOCK_META[exam].minutes * 60_000 })
    }} />
  }
  return <Runner s={state} set={setState}
    onTimeUp={() => {
      const answered = state.qs.filter((q) => isAnswered(q, state.answers[q.n])).length
      const away = Date.now() - (state.seenAt ?? state.startedAt) > 90_000 || Date.now() - state.endsAt > 60_000
      if (answered > 0 && !away) { const final = { ...state, finished: true }; localStorage.removeItem(KEY(sid, exam)); void saveOnce(final).then(() => setResult(final)) }
      else setTimeUp(true)
    }}
    onFinish={async (final) => {
      localStorage.removeItem(KEY(sid, exam))
      // an empty test is never saved as a result (it would count as a mock done with 0)
      if (!final.qs.some((q) => isAnswered(q, final.answers[q.n]))) { setState(null); setEmpty(true); return }
      await saveOnce(final)
      setResult(final)
    }} />
}

/** Time ran out while she was away: start again (a fresh timer) or hand in what she has. Never handed in by itself. */
function TimeUp({ answered, total, restart, finish }: { answered: number; total: number; restart: () => void; finish: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="mx-auto max-w-lg py-12 text-center" lang="uk">
      <div className="text-5xl">⏱</div>
      <h1 className="h-display mt-4 text-3xl">Час тесту вийшов<span className="text-orange">.</span></h1>
      <p className="mt-3 font-semibold">{answered === 0 ? 'Поки тебе не було, таймер дійшов до кінця, а відповідей у тесті немає. Нічого не зараховано.' : `Поки тебе не було, таймер дійшов до кінця. Відповідей: ${answered} з ${total}.`}</p>
      <p className="mt-1 text-sm text-muted">Почни заново, коли матимеш {total === 60 ? 60 : 80} хвилин без перерви — як на справжньому іспиті.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button className="btn btn-primary" onClick={restart}>Почати заново</button>
        {answered > 0 && <button className="btn btn-ghost" disabled={busy} onClick={async () => { setBusy(true); await finish() }}>{busy ? '…' : `Завершити з тим, що є (${answered})`}</button>}
        <Link to="/" className="btn btn-ghost">Пізніше</Link>
      </div>
    </div>
  )
}

/** “Finish” with not a single answer: nothing is saved. */
function EmptyMock({ onBack }: { onBack: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-12 text-center" lang="uk">
      <div className="text-5xl">📝</div>
      <h1 className="h-display mt-4 text-3xl">Тест не зараховано<span className="text-orange">.</span></h1>
      <p className="mt-3 font-semibold">У тесті не було жодної відповіді, тож він не зберігся й нічого не зіпсував. Пробний тест і далі чекає на тебе.</p>
      <div className="mt-6 flex justify-center gap-3"><button className="btn btn-primary" onClick={onBack}>Почати знову</button><Link to="/" className="btn btn-ghost">На Today</Link></div>
    </div>
  )
}

async function saveMock(sid: string, s: MockState) {
  const r = scoreMock(s)
  for (const q of s.qs) {
    const ans = s.answers[q.n]
    const answered = isAnswered(q, ans)
    await saveAttempt(sid, {
      item_id: q.id, answer: ans == null ? '' : Array.isArray(ans) ? ans.join('|') : String(ans),
      correct: isCorrect(q, ans), skipped: !answered,
      eliminated: q.kind === 'mcq' ? (s.crossed[q.n]?.length ?? 0) : null, time_ms: 0, context: 'mock',
    })
  }
  const row: TestResult = {
    id: uid(), student_id: sid, exam: s.exam, kind: 'mock', date: isoDay(),
    correct: r.correct, wrong: r.wrong, skipped: r.skipped, wf_filled: s.exam === 'en' ? r.wfFilled : null,
    score: round2(r.score), percentile: null, by_section: r.bySection,
    note: `In-app mock · ${Math.round((Math.min(Date.now(), s.endsAt) - s.startedAt) / 60000)} min · blind guesses: ${r.blind}`,
    updated_at: nowTs(), deleted: false,
  }
  await write('test_results', row)
}

function Intro({ exam, ready, next, onStart }: { exam: Exam; ready: boolean; next: ReturnType<typeof nextMock>; onStart: () => void }) {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const meta = MOCK_META[exam]
  const rules = settings.rules.slice(0, 3).filter((r) => r.trim() && !isTagged(r))
  return (
    <div className="mx-auto max-w-2xl py-4">
      <BackLink fallback="/train" />
      <div className="eyebrow mt-6">Mock test · as in the real exam</div>
      <h1 className="h-display mt-2 text-5xl md:text-6xl">{EXAM_META[exam].en} mock<span className="text-orange">.</span></h1>
      {next.set ? (
        <p className="mt-4 rounded-2xl bg-matcha p-3 text-sm font-semibold text-ink" lang="uk">Пробний тест {next.done + 1} з {next.planned} у застосунку. Це повністю новий тест: жодне з цих {meta.items} завдань не трапляється в тренажерах.</p>
      ) : (
        <div className="mt-4 rounded-2xl border border-line p-4 text-sm" lang="uk">
          <p className="font-bold">Пробних у застосунку пройдено: {next.done} з {next.planned}.</p>
          <p className="mt-1">{next.nextWeek ? `Наступний новий тест відкриється на тижні ${next.nextWeek}.` : 'Усі пробні тести в застосунку пройдено.'} Між ними — офіційні тести SCIO у PDF: Library → Official tests. Результат можна внести самостійно.</p>
        </div>
      )}
      <p className="mt-2 text-xs text-muted" lang="uk">Завдання створені школою ABROAD за форматом SCIO; це не офіційний тест SCIO.</p>
      <ul className="mt-6 space-y-2 font-semibold">
        <li>• {meta.items} questions · {meta.minutes} minutes · one timer for the whole test</li>
        <li>• +1 correct · −⅓ wrong · 0 skipped{exam === 'en' ? ' · 53–60 no penalty — always write something' : ' · synonym + antonym counts only if both are right'}</li>
        <li>• Можна вільно переходити між питаннями, позначати їх і змінювати відповіді до кінця тесту</li>
        {exam === 'en' && <li>• Кожен запис звучить двічі й починається сам</li>}
        <li>• No calculator{exam === 'gap' ? '' : ', no dictionary'}</li>
      </ul>
      <Card tone="matcha" className="mt-6">
        <div className="text-xs font-bold uppercase tracking-wider">My 3 rules</div>
        {rules.length ? (
          <ol className="mt-2 space-y-1">{rules.map((r, k) => <li key={k} className="hand text-2xl leading-tight">{k + 1}. {r}</li>)}</ol>
        ) : (
          <p className="mt-2 text-sm"><span lang="uk">Ти ще не записав(-ла) свої правила.</span> <Link to="/rules" className="font-bold underline">Write them now</Link> — <span lang="uk">це займе хвилину.</span></p>
        )}
        <p className="mt-3 text-sm font-semibold">Викреслив(-ла) хоч один — відповідай. Нічого не викреслено — пропускай. 90 секунд без руху — познач і йди далі.</p>
      </Card>
      <p className="mt-4 text-sm"><Ua>Пробний тест можна закрити й продовжити пізніше — таймер іде далі, як на справжньому іспиті. Результат побачить Анастасія.</Ua></p>
      <button className="btn btn-primary mt-6 !min-h-14 !px-10 text-lg" disabled={!ready || !next.set} onClick={onStart}>Start the {meta.minutes}-minute test</button>
    </div>
  )
}

function Runner({ s, set, onFinish, onTimeUp }: { s: MockState; set: (f: (x: MockState | null) => MockState | null) => void; onFinish: (s: MockState) => Promise<void>; onTimeUp: () => void }) {
  const nav = useNavigate()
  const [cur, setCur] = useState(1)
  const [now, setNow] = useState(Date.now())
  const [toast, setToast] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const shown = useRef<Set<string>>(new Set())
  const meta = MOCK_META[s.exam]
  const left = (s.endsAt - now) / 1000
  const q = s.qs[cur - 1]
  const item = qItem(q) as McqItem | WfItem
  const answeredCount = s.qs.filter((x) => isAnswered(x, s.answers[x.n])).length

  const upFired = useRef(false)
  const finish = useCallback(async () => {
    if (saving || upFired.current) return
    upFired.current = true
    setSaving(true)
    await onFinish({ ...s, finished: true })
  }, [s, onFinish, saving])

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  // while the test is on screen, remember it (every 10 s): if time runs out while she is away, nothing is handed in by itself
  useEffect(() => {
    const tick = () => { if (document.visibilityState === 'visible') set((x) => (x && Date.now() < x.endsAt ? { ...x, seenAt: Date.now() } : x)) }
    tick()
    const t = setInterval(tick, 10_000)
    return () => clearInterval(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const elapsedMin = (now - s.startedAt) / 60000
    if (elapsedMin >= meta.half && !shown.current.has('half')) {
      shown.current.add('half')
      setToast(`Половина часу (${meta.half} хв): відповіді на ${answeredCount}/${meta.items}, позначено ${s.flags.length}.`)
    }
    if (left <= 120 && left > 0 && !shown.current.has('end')) {
      shown.current.add('end')
      setToast(s.exam === 'en' ? 'Останні 2 хвилини: жодних порожніх 53–60 і жодного вгадування навмання.' : 'Останні 2 хвилини: не вгадуй навмання — пропускай те, що не звузиш.')
    }
    // once only: this effect runs every second, and the save takes a moment (a second call saved the test twice)
    if (left <= 0 && !saving && !upFired.current) { upFired.current = true; onTimeUp() }
  }, [now, left, meta, answeredCount, s, finish, saving]) // eslint-disable-line react-hooks/exhaustive-deps

  const setAnswerQ = (qx: MockQ, a: Answer | undefined) => set((x) => x && ({ ...x, answers: { ...x.answers, [qx.n]: a as Answer } }))
  const setAnswer = (a: Answer | undefined) => setAnswerQ(q, a)
  const toggleCrossQ = (qx: MockQ, k: number, second = false) => set((x) => {
    if (!x) return x
    const key = second ? 'crossed2' : 'crossed'
    const list = x[key][qx.n] ?? []
    const next = list.includes(k) ? list.filter((v) => v !== k) : [...list, k]
    const ans = x.answers[qx.n]
    let answers = x.answers
    if (!second && ans === k) { answers = { ...answers }; delete answers[qx.n] }
    if (Array.isArray(ans) && ans[second ? 1 : 0] === k) answers = { ...answers, [qx.n]: second ? [ans[0], null] : [null, ans[1]] }
    return { ...x, [key]: { ...x[key], [qx.n]: next }, answers }
  })
  const toggleCross = (k: number, second = false) => toggleCrossQ(q, k, second)
  const toggleFlagQ = (qx: MockQ) => set((x) => x && ({ ...x, flags: x.flags.includes(qx.n) ? x.flags.filter((f) => f !== qx.n) : [...x.flags, qx.n] }))
  const toggleFlag = () => toggleFlagQ(q)

  /** questions that share one text or recording are shown together, as on the paper test */
  const groupOf = (qx: MockQ): MockQ[] => {
    const it = qx.kind === 'mcq' ? (qItem(qx) as McqItem | undefined) : undefined
    return it?.set ? s.qs.filter((y) => y.kind === 'mcq' && (qItem(y) as McqItem | undefined)?.set === it.set) : [qx]
  }
  const grp = groupOf(q)
  // jumping to a question inside a shared text: bring it into view
  const lastCur = useRef(cur)
  useEffect(() => {
    if (lastCur.current !== cur && grp.length > 1 && grp[0].n !== cur) document.getElementById(`mq-${cur}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    lastCur.current = cur
  }, [cur]) // eslint-disable-line react-hooks/exhaustive-deps
  const go = (n: number) => setCur(Math.min(s.qs.length, Math.max(1, n)))
  const goNext = () => go(grp[grp.length - 1].n + 1)
  const goPrev = () => { const p = grp[0].n - 1; if (p >= 1) go(groupOf(s.qs[p - 1])[0].n) }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') { if (e.key === 'Enter') goNext(); return }
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key.toLowerCase() === 'f') toggleFlag()
      if (q.kind !== 'mcq') return
      const m = item as McqItem
      const d = '1234'.indexOf(e.key), sd = '!@#$'.indexOf(e.key), d2 = '5678'.indexOf(e.key), sd2 = '%^&*'.indexOf(e.key)
      if (e.shiftKey && (sd >= 0 || d >= 0)) { toggleCross(sd >= 0 ? sd : d); return }
      if (m.pair && e.shiftKey && (sd2 >= 0 || d2 >= 0)) { toggleCross(sd2 >= 0 ? sd2 : d2, true); return }
      if (d >= 0) pick(d)
      if (m.pair && d2 >= 0) pick(d2, true)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  const pickQ = (qx: MockQ, k: number, second = false) => {
    const m = qItem(qx) as McqItem
    const cx = (second ? s.crossed2 : s.crossed)[qx.n] ?? []
    if (cx.includes(k)) return
    if (m.pair) {
      const a = (s.answers[qx.n] as [number | null, number | null] | undefined) ?? [null, null]
      setAnswerQ(qx, second ? [a[0], k] : [k, a[1]])
    } else setAnswerQ(qx, s.answers[qx.n] === k ? undefined : k)
  }
  const pick = (k: number, second = false) => pickQ(q, k, second)

  const sectionLabel = TASK_TYPES.find((t) => t.id === q.type)
  const unanswered = s.qs.filter((x) => !isAnswered(x, s.answers[x.n]))
  const emptyWf = unanswered.filter((x) => x.kind === 'wf')

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-2rem)] w-full min-w-0 max-w-6xl flex-col">
      <div className="sticky top-0 z-10 -mx-5 min-w-0 border-b border-line bg-bg/95 px-5 pb-3 pt-1 backdrop-blur md:mx-0 md:px-0">
        <div className="top-bar flex items-center gap-3">
          <button onClick={() => nav('/train')} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line" title="Pause (the timer keeps running)">✕</button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{EXAM_META[s.exam].en} mock · {sectionLabel?.en} (Q{sectionLabel?.range[0]}–{sectionLabel?.range[1]})</div>
            <div className="text-xs text-muted">{answeredCount}/{s.qs.length} answered · {s.flags.length} flagged</div>
          </div>
          <div className={`h-title rounded-xl px-3 py-1.5 text-xl tabular-nums ${left <= 300 ? 'bg-orange text-ink' : 'bg-fg text-bg'}`}>{fmt(left)}</div>
          <button className="btn btn-dark !min-h-10 text-sm" onClick={() => setConfirm(true)}>Finish</button>
        </div>
        <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
          {s.qs.map((x) => {
            const a = isAnswered(x, s.answers[x.n])
            const f = s.flags.includes(x.n)
            return (
              <button key={x.n} onClick={() => setCur(x.n)}
                className={`relative h-8 min-w-8 shrink-0 rounded-md text-xs font-bold tabular-nums ${x.n === cur ? 'ring-2 ring-orange' : ''} ${a ? 'bg-fg text-bg' : 'border border-line bg-card'}`}>
                {x.n}{f && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-orange" />}
              </button>
            )
          })}
        </div>
      </div>

      {toast && (
        <div className="pop mt-3 flex items-start justify-between gap-3 rounded-2xl bg-orange-100 p-3 text-sm font-semibold text-ink">
          <span>{toast}</span><button className="font-bold" onClick={() => setToast('')}>✕</button>
        </div>
      )}

      <div className={`mt-4 grid flex-1 gap-6 ${q.kind === 'mcq' && ((item as McqItem).passage || (item as McqItem).audio || (item as McqItem).chart) ? 'md:grid-cols-2' : ''}`}>
        {q.kind === 'mcq' && <div className="md:sticky md:top-36 md:self-start"><LeftPanel item={item as McqItem} s={s} q={q} set={set} /></div>}
        <div className="flex flex-col">
          {grp.length > 1 && <p className="mb-3 text-xs font-semibold text-muted" lang="uk">Питання {grp[0].n}–{grp[grp.length - 1].n} до цього {(item as McqItem).audio ? 'запису' : 'тексту'}. Спершу прочитай питання — потім {(item as McqItem).audio ? 'слухай' : 'текст'}.</p>}
          <div className="flex flex-col gap-6">
            {grp.map((qx) => {
              const it = qItem(qx) as McqItem | WfItem
              const isCur = qx.n === q.n
              return (
                <div key={qx.n} id={`mq-${qx.n}`} onClickCapture={() => { if (!isCur) { lastCur.current = qx.n; setCur(qx.n) } }} className={grp.length > 1 ? `rounded-3xl p-3 transition ${isCur ? 'bg-card ring-2 ring-orange/60' : ''}` : ''}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className={`h-title ${grp.length > 1 ? 'text-xl' : 'text-2xl'}`}>Question {qx.n}</span>
                    <button onClick={() => toggleFlagQ(qx)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${s.flags.includes(qx.n) ? 'bg-orange text-ink' : 'border border-line'}`}>⚑ {s.flags.includes(qx.n) ? 'Flagged' : grp.length > 1 ? 'Flag' : 'Flag to come back'}</button>
                  </div>
                  {qx.kind === 'wf' ? (
                    <WfQuestion item={it as WfItem} value={(s.answers[qx.n] as string) ?? ''} onChange={(v) => setAnswerQ(qx, v)} />
                  ) : (
                    <McqQuestion item={it as McqItem} ans={s.answers[qx.n]} crossed={s.crossed[qx.n] ?? []} crossed2={s.crossed2[qx.n] ?? []} pick={(k, sec) => pickQ(qx, k, sec)} cross={(k, sec) => toggleCrossQ(qx, k, sec)} compact={grp.length > 1} />
                  )}
                </div>
              )
            })}
          </div>
          <div className="safe-bottom mt-auto flex items-center justify-between gap-3 pt-6">
            <button className="btn btn-ghost" disabled={grp[0].n === 1} onClick={goPrev}>← Previous</button>
            <span className="hidden text-center text-xs text-muted lg:inline">1–4 choose · Shift+1–4 cross out · F flag · ← → move</span>
            <button className="btn btn-dark" disabled={grp[grp.length - 1].n === s.qs.length} onClick={goNext}>Next →</button>
          </div>
        </div>
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-5" onClick={() => setConfirm(false)}>
          <div className="w-full max-w-md rounded-3xl bg-bg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="h-title text-2xl">Finish the test?</div>
            <p className="mt-2 font-semibold">{unanswered.length} unanswered · {s.flags.length} flagged · {fmt(left)} left</p>
            {emptyWf.length > 0 && <p className="mt-2 rounded-2xl bg-orange-100 p-3 text-sm font-bold text-ink">Питання {emptyWf.map((x) => x.n).join(', ')} (53–60) порожні — штрафу там немає, впиши хоч щось!</p>}
            <div className="mt-5 flex gap-3">
              <button className="btn btn-primary" disabled={saving} onClick={() => void finish()}>{saving ? 'Saving…' : 'Finish and see results'}</button>
              <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Back to the test</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LeftPanel({ item, s, q, set }: { item: McqItem; s: MockState; q: MockQ; set: (f: (x: MockState | null) => MockState | null) => void }) {
  if (item.audio) return <MockAudio key={item.audio.src} src={item.audio.src} title={item.audio.title} plays={s.plays[item.audio.src] ?? 0} onPlayed={() => set((x) => x && ({ ...x, plays: { ...x.plays, [item.audio!.src]: (x.plays[item.audio!.src] ?? 0) + 1 } }))} />
  if (item.chart) return <div className="rounded-3xl border border-line bg-card p-5"><ChartView chart={item.chart} /></div>
  if (!item.passage) return null
  const p = item.passage
  return (
    <div className="max-h-[42dvh] overflow-y-auto rounded-3xl border border-line bg-card p-5 md:max-h-[68vh]">
      {p.title && <div className="eyebrow mb-3">{p.title}</div>}
      {p.text && <PassageText text={p.text} current={item.gap} filled={{}} />}
      {p.parts && <p className="leading-relaxed">{p.parts.map((t, k) => <span key={k} className={(s.crossed[q.n] ?? []).includes(k) ? 'text-muted line-through' : ''}><b className="mr-1 text-accent">({LETTERS[k]})</b>{t} </span>)}</p>}
      {item.grid && <GridScratch key={item.set ?? item.id} grid={item.grid} />}
    </div>
  )
}

/** Exam audio, as in the real test: starts by itself when you reach the recording, plays twice, then locks.
 *  Read the questions while it starts — the stems, not the options. */
function MockAudio({ src, title, plays, onPlayed }: { src: string; title: string; plays: number; onPlayed: () => void }) {
  const el = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(0)
  const [wait, setWait] = useState(0)
  const [blocked, setBlocked] = useState(false)
  const count = useRef(plays)
  const start = () => { const e = el.current; if (!e) return; e.currentTime = 0; e.play().then(() => setBlocked(false)).catch(() => setBlocked(true)) }
  // first play starts on its own
  useEffect(() => { if (count.current === 0) start() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // the pause between the two plays
  useEffect(() => {
    if (wait <= 0) return
    const id = setTimeout(() => { if (wait === 1) { setWait(0); start() } else setWait(wait - 1) }, 1000)
    return () => clearTimeout(id)
  }, [wait]) // eslint-disable-line react-hooks/exhaustive-deps
  const ended = () => { setPlaying(false); count.current += 1; onPlayed(); if (count.current === 1) setWait(5) }
  const done = plays >= 2 && !playing
  const canPress = !playing && wait === 0 && count.current < 2 && (blocked || count.current === 1)
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-line bg-card p-5">
      <div className="eyebrow">Listening · {title}</div>
      <audio ref={el} src={src} preload="auto" onPlay={() => setPlaying(true)} onEnded={ended}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <div className="flex items-center gap-4">
        <button disabled={!canPress} onClick={start}
          className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-xl ${canPress ? 'bg-orange text-ink' : 'bg-grey-200 text-muted dark:bg-ink-800'}`} aria-label="Play">{playing ? '♪' : '▶'}</button>
        <div className="flex-1">
          <div className="text-sm font-bold">{playing ? `Playing · ${count.current + 1} of 2` : wait > 0 ? `Second play in ${wait}…` : done ? 'Played twice' : canPress ? 'Press ▶ to play' : 'Starting…'}</div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-grey-200 dark:bg-ink-800"><div className="h-full bg-orange" style={{ width: dur ? `${(t / dur) * 100}%` : '0%' }} /></div>
        </div>
      </div>
      {!done && <p className="text-xs text-muted" lang="uk">Як на іспиті: запис починається сам і звучить двічі. Поки він стартує — пробіжи очима <b>питання</b> (не варіанти).</p>}
    </div>
  )
}

function McqQuestion({ item, ans, crossed, crossed2, pick, cross, compact = false }: { item: McqItem; ans: Answer | undefined; crossed: number[]; crossed2: number[]; pick: (k: number, second?: boolean) => void; cross: (k: number, second?: boolean) => void; compact?: boolean }) {
  const sel1 = Array.isArray(ans) ? ans[0] : (ans as number | undefined)
  const sel2 = Array.isArray(ans) ? ans[1] : undefined
  const group = (opts: string[], sel: number | null | undefined, cx: number[], second: boolean) => (
    <div className="flex flex-col gap-2.5">
      {opts.map((o, k) => {
        const x = cx.includes(k)
        return (
          <div key={k} className={`flex items-stretch overflow-hidden rounded-2xl border-2 ${sel === k ? 'border-orange bg-orange text-ink' : 'border-line bg-card'}`}>
            <button disabled={x} onClick={() => pick(k, second)} className={`flex flex-1 items-center gap-3 px-4 py-2 text-left font-semibold ${compact ? 'min-h-11' : 'min-h-14'}`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-current text-xs font-bold">{second ? LETTERS2[k] : LETTERS[k]}</span>
              <span className={x ? 'text-muted line-through decoration-2 decoration-orange-700' : ''}>{item.passage?.parts && !second ? `Part ${LETTERS[k]}` : o}</span>
            </button>
            <button onClick={() => cross(k, second)} aria-label="Cross out" className={`w-12 shrink-0 border-l border-line text-lg font-bold ${x ? 'bg-fg text-bg' : 'text-muted'}`}>✕</button>
          </div>
        )
      })}
    </div>
  )
  return (
    <div className="flex flex-col gap-4">
      <div className={`font-semibold leading-snug ${compact ? 'text-base md:text-lg' : 'text-lg md:text-xl'}`}>{renderStem(item.stem)}</div>
      {item.pair && <div className="text-xs font-bold uppercase tracking-wider text-muted">Synonym (A–D)</div>}
      {group(item.options, sel1, crossed, false)}
      {item.pair && <><div className="text-xs font-bold uppercase tracking-wider text-muted">Antonym (E–H)</div>{group(item.pair.options, sel2, crossed2, true)}</>}
      {!compact && <p className="text-xs text-muted" lang="uk">Натисни на відповідь ще раз, щоб скасувати.</p>}
    </div>
  )
}

function WfQuestion({ item, value, onChange }: { item: WfItem; value: string; onChange: (v: string) => void }) {
  const [before, after] = item.sentence.split('___')
  return (
    <div className="flex flex-col gap-5">
      <div className="eyebrow">Use the word in capitals to form a word that fits the gap</div>
      <p className="text-2xl font-semibold leading-snug">{before}<span className="mx-1 inline-block min-w-24 border-b-2 border-fg px-1 text-accent">{value || ' '}</span>{after} <span className="font-black text-accent">({item.base})</span></p>
      <input className="field text-center text-2xl" value={value} onChange={(e) => onChange(e.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder="type the word" />
      <p className="text-xs text-muted" lang="uk">53–60 без штрафу: якщо не знаєш — все одно впиши здогадку.</p>
    </div>
  )
}

function Results({ s }: { s: MockState }) {
  const r = useMemo(() => scoreMock(s), [s])
  const [review, setReview] = useState(false)
  const types = TASK_TYPES.filter((t) => t.exam === s.exam)
  return (
    <div className="mx-auto max-w-3xl py-4">
      <div className="eyebrow">{EXAM_META[s.exam].en} mock · results</div>
      <div className="mt-3 flex items-end gap-4">
        <div className="h-display text-8xl tabular-nums">{round2(r.score)}</div>
        <div className="pb-3 font-bold">/ {s.qs.length}<br /><span className="text-sm text-muted">+1 / −⅓ / 0{s.exam === 'en' ? ' · 53–60 no penalty' : ''}</span></div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="rounded-3xl bg-matcha p-4 text-ink"><div className="h-display text-4xl">{r.correct}</div><div className="text-xs font-bold uppercase">correct</div></div>
        <div className="rounded-3xl bg-orange-100 p-4 text-ink"><div className="h-display text-4xl">{r.wrong}</div><div className="text-xs font-bold uppercase">growth points</div></div>
        <div className="rounded-3xl border border-line p-4"><div className="h-display text-4xl">{r.skipped}</div><div className="text-xs font-bold uppercase">skipped</div></div>
        <div className="rounded-3xl bg-fg p-4 text-bg"><div className="h-display text-4xl">{r.blind}</div><div className="text-xs font-bold uppercase">blind guesses</div></div>
      </div>
      {s.exam === 'en' && <p className="mt-4 font-semibold">53–60 filled: {r.wfFilled}/8 {r.wfFilled === 8 ? '✓' : ''}</p>}
      {r.blind === 0 && r.correct + r.wrong > 0 && <p className="mt-2 rounded-2xl bg-matcha p-3 font-bold text-ink">No blind guesses — exactly your rule ✓</p>}

      <Card className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="py-2">Section</th><th>✓</th><th>✗</th><th>—</th><th>Points</th></tr></thead>
          <tbody className="divide-y divide-line">
            {types.map((t) => {
              const [c, w, k] = r.bySection[t.id] ?? [0, 0, 0]
              if (c + w + k === 0) return null
              return <tr key={t.id}><td className="py-2 font-bold">{t.en} <span className="font-normal text-muted">Q{t.range[0]}–{t.range[1]}</span></td><td>{c}</td><td>{w}</td><td>{k}</td><td className="font-bold">{round2(c - (t.noPenalty ? 0 : w / 3))}</td></tr>
            })}
          </tbody>
        </table>
      </Card>

      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn btn-ghost" onClick={() => setReview((x) => !x)}>{review ? 'Hide review' : 'Review all answers'}</button>
        <Link to="/train" className="btn btn-dark">Done</Link>
      </div>
      <p className="mt-3 text-sm"><Ua>Результат збережено — Викладач побачить його у вкладці «Результати». Помилки потрапили в «Підтягнути».</Ua></p>

      {review && (
        <ol className="mt-6 space-y-3">
          {s.qs.map((q) => {
            const it = qItem(q)!
            const ans = s.answers[q.n]
            const ok = isCorrect(q, ans)
            const answered = isAnswered(q, ans)
            const right = q.kind === 'wf' ? (it as WfItem).answers[0] : `${LETTERS[(it as McqItem).answer]}${(it as McqItem).pair ? ` + ${LETTERS2[(it as McqItem).pair!.answer]}` : ''}`
            const yours = !answered ? '—' : q.kind === 'wf' ? String(ans) : Array.isArray(ans) ? `${LETTERS[ans[0]!]} + ${LETTERS2[ans[1]!]}` : LETTERS[ans as number]
            return (
              <li key={q.n} className={`rounded-2xl border p-3 text-sm ${ok ? 'border-matcha' : answered ? 'border-orange-700' : 'border-line'}`}>
                <div className="font-bold">{q.n}. {q.kind === 'wf' ? `${(it as WfItem).sentence} (${(it as WfItem).base})` : (it as McqItem).stem.replace(/\*\*/g, '').split('\n')[0]}</div>
                <div>Your answer: <b>{yours}</b> · correct: <b>{right}</b></div>
                <div className="text-muted" lang="uk">{(it as McqItem | WfItem).explain}</div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
