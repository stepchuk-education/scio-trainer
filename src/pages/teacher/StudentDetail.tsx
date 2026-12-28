import { WordTags } from '../../ui/WordTags'
import { dictWord } from '../../lib/dictionary'
import { MATH_WORDS, mathsOn } from '../../lib/mathWords'
const MATH_IDS = new Set(MATH_WORDS.map((d) => d.id))
import { useEffect, useMemo, useState } from 'react'
import { perDayOf } from '../../lib/dailyWords'
import { planOf, wordPlan, wordsOf, type WordPlan } from '../../lib/wordPlan'
import { BackLink } from '../../ui/Back'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useToday } from '../../lib/hooks'
import { addDays, fmtEn, fmtUa, daysBetween } from '../../lib/dates'
import { currentWeek, getWeeks, nextExam, weekSoFar, weekTitle } from '../../lib/program'
import { wordStats, streakOf } from '../../lib/stats'
import { saveSettingsAsTeacher, saveWeekStatus, resetStudentAsTeacher, removeStudentAsTeacher } from '../../lib/repo'
import { openWeeks, isWeekOpen } from '../../lib/access'
import { snapshot, type FlagGo } from './snapshot'
import Activity from './Activity'
import WeekScoreView from '../../ui/WeekScore'
import { studentStatus, STATUS_DOT, STATUS_LABEL } from '../../lib/status'
import { weekScore } from '../../lib/weekScore'
import { examPlan, readInfo, withInfo, MODE_UA, TESTS_UA, type Tests, type WorkMode } from '../../lib/info'
import { CoursePath } from './SnapshotUI'
import WeekSummary from '../../ui/WeekSummary'
import { weekSummary } from '../../lib/summary'
import { preparation, mockAverages } from '../../lib/readiness'
import { MockScores } from '../../ui/Readiness'
import { readNotes, writeNotesAsTeacher } from '../../lib/notes'
import { theorySummary, theoryTopics, STATUS_UI, type TheoryTopic } from '../../lib/theory'
import { Bar, Card, Pill, Stat } from '../../ui/kit'
import { useStudentData, type StudentData } from './useStudentData'
import Results from './Results'
import HelpCard, { ReloadStudent } from './HelpCard'
import TrapGrid from './TrapGrid'
import DictCard from './DictCard'
import { withDict } from '../../lib/dictionary'
import GamesTab from './GamesTab'
import PlanCard from './PlanCard'
import { OfficialPdfs } from './Results'
import Accuracy from './Accuracy'
import { timeSplit } from '../../lib/timeSplit'
import { fmtMin } from './Activity'
import { mcqById, statKey, type McqItem } from '../../lib/items'
import type { ItemAttempt } from '../../lib/types'
import { latestByItem } from '../../lib/practice'
import { pullUpBlocks } from '../../lib/pullUp'
import { typeById } from '../../lib/taskTypes'
import { NORM } from '../../lib/norms'
import ItemReview from './ItemReview'
import ProgressPanel from '../../ui/ProgressPanel'
import { OFFICIAL_TESTS } from '../../content/officialTests'
import type { Snapshot } from './snapshot'
import { useSingleOpen } from '../../ui/singleOpen'
import type { WordProgress } from '../../lib/types'

/* Areas, so the teacher opens the one she works on; Overview is the student's Today plus what to help with.
   The programme lives in the Overview (the student's to-do); settings, questionnaire and results are in ⋯. */
// named like the sections of the real SCIO test
const TABS = ['Огляд', 'Listening', 'Reading', 'Use of English', 'GAP', 'Слова', 'Ігри', 'Теорія і секретики'] as const
const MORE = ['Результати тестів', 'Анкета', 'Налаштування програми'] as const
type Tab = (typeof TABS)[number] | (typeof MORE)[number]

export default function StudentDetail() {
  const { id = '' } = useParams()
  const { data, loading, error, reload } = useStudentData(id)
  const [tab, setTab] = useState<Tab>(() => (new URLSearchParams(window.location.search).get('tab') === 'words' ? 'Слова' : 'Огляд'))
  const [more, setMore] = useState(false)
  const [wordFilter, setWordFilter] = useState<WordFilter>('all')
  const openTab = (t: Tab) => { setTab(t); setMore(false); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const today = useToday()

  if (error) return <Card tone="line">Помилка завантаження: {error} <button className="btn btn-ghost ml-3" onClick={() => void reload()}>Ще раз</button></Card>
  if (!data) return <div className="text-muted">{loading ? 'Завантаження…' : ''}</div>
  const gap = readInfo(data.settings)?.tests !== 'en'
  const snap = snapshot(data, today)

  return (
    <ReloadStudent.Provider value={() => void reload()}>
    <div>
      <div className="mb-2 flex items-center justify-between gap-2 [&>*:first-child]:mb-0">
        <BackLink fallback="/" />
        {/* one line on a phone too: short labels */}
        <div className="flex shrink-0 gap-2">
          <Link to={`/s/${id}/view`} className="btn btn-primary !min-h-9 !px-3 text-sm">👁 <span className="hidden sm:inline">Переглянути </span>як учень</Link>
          <button className="btn btn-ghost !min-h-9 !px-3 text-sm" title="Оновити дані учня" onClick={() => void reload()} disabled={loading}>{loading ? '…' : '↻'}<span className="hidden sm:inline">{loading ? ' Оновлюю' : ' Оновити'}</span></button>
        </div>
      </div>
      <Header data={data} today={today} />
      <div className="relative -mx-5 mb-6 flex gap-1.5 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {TABS.filter((t) => t !== 'GAP' || gap).map((t) => (
          <button key={t} onClick={() => openTab(t)} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ${tab === t ? 'bg-fg text-bg' : 'border border-line'}`}>{t}</button>
        ))}
        <button onClick={() => setMore(!more)} aria-expanded={more} className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-bold ${(MORE as readonly string[]).includes(tab) ? 'bg-fg text-bg' : 'border border-line'}`}>⋯</button>
      </div>
      {more && (
        <div className="pop -mt-4 mb-6 flex flex-wrap gap-1.5">
          {MORE.map((t) => <button key={t} onClick={() => openTab(t)} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${tab === t ? 'bg-fg text-bg' : 'border border-dashed border-line'}`}>{t}</button>)}
        </div>
      )}
      {tab === 'Огляд' && <Overview data={data} today={today} onTab={openTab} onSaved={reload} />}
      {tab === 'Слова' && <WordsTab data={data} today={today} filter={wordFilter} setFilter={setWordFilter} snap={snap} />}
      {tab === 'Ігри' && <GamesTab data={data} />}
      {tab === 'Listening' && <AreaTab data={data} s={snap} today={today} area="listening" />}
      {tab === 'Reading' && <AreaTab data={data} s={snap} today={today} area="reading" />}
      {tab === 'Use of English' && <UseOfEnglish data={data} s={snap} today={today} />}
      {tab === 'GAP' && <AreaTab data={data} s={snap} today={today} area="gap" />}
      {tab === 'Теорія і секретики' && <div className="flex flex-col gap-4"><Card><HelpCard data={data} s={snap} today={today} areas={['theory', 'strategy']} plan={false} /></Card><div className="grid gap-4 md:grid-cols-3"><TheoryCard data={data} today={today} /></div></div>}
      {tab === 'Налаштування програми' && <><ProgramTab data={data} sid={id} today={today} onSaved={reload} /><ManageStudent sid={id} name={data.name} onReset={reload} /></>}
      {tab === 'Анкета' && <InfoCard data={data} onSaved={reload} />}
      {tab === 'Результати тестів' && <Results data={data} sid={id} onSaved={reload} />}
    </div>
    </ReloadStudent.Provider>
  )
}

function Header({ data, today }: { data: StudentData; today: string }) {
  const words = [...wordsOf(planOf(data.settings).packs, data.custom), ...(mathsOn(data.settings) ? MATH_WORDS.map(dictWord) : [])]
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  const s = wordStats(words, map, today)
  const streak = streakOf(data.logs, data.games, today, data.attempts)
  const exam = nextExam(today, data.settings.attempt1, data.settings.attempt2)
  const last = [...data.logs.map((l) => l.created_at), ...data.games.map((g) => g.created_at), ...data.attempts.map((a) => a.created_at)].sort().pop()
  const week = currentWeek(today, data.settings.attempt2)
  return (
    <section className="mb-6 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
      <div>
        <div className="eyebrow mb-2">{week ? weekTitle(week, 'en') : 'Program'} · {fmtUa(today)}</div>
        <h1 className="h-display text-4xl md:text-6xl">{data.name || 'Учень'}<span className="text-orange">.</span></h1>
        {(() => { const i = readInfo(data.settings); return i?.mode || i?.tests ? <div className="mt-2 flex flex-wrap gap-1.5">{i.mode && <Pill tone={i.mode === 'teacher' ? 'matcha' : 'line'}>{MODE_UA[i.mode]}</Pill>}{i.tests && <Pill tone="line">{TESTS_UA[i.tests]}</Pill>}</div> : null })()}
        {/* the status is on her path card below (the same one she sees) */}
        <p className="mt-2 text-sm text-muted">{last ? `Остання активність: ${new Date(last).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Ще не займалася'}</p>
      </div>
      <div className="grid grid-cols-3 gap-3 md:gap-8">
        <HeadStat value={streak} label="днів поспіль" />
        <HeadStat value={<>{s.ever}<span className="text-base text-muted md:text-xl">/{s.total}</span></>} label="слів пройдено" />
        {examPlan(data.settings).dateKnown
          ? <HeadStat value={exam?.days ?? '—'} label={exam ? `днів до спроби ${exam.n}` : 'спроби завершено'} />
          : <HeadStat value="?" label="дата тесту не вказана" />}
      </div>
    </section>
  )
}


const HeadStat = ({ value, label }: { value: React.ReactNode; label: string }) => (
  <div className="min-w-0">
    <div className="h-display text-3xl tabular-nums md:text-4xl">{value}</div>
    <div className="mt-1 text-[10px] font-bold uppercase leading-tight tracking-wider md:text-xs">{label}</div>
  </div>
)

function Overview({ data, today, onTab, onSaved }: { data: StudentData; today: string; onTab: (t: Tab) => void; onSaved: () => void }) {
  const snap = snapshot(data, today)
  const prepInput = { today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, packs: planOf(data.settings).packs, maths: mathsOn(data.settings), perDay: perDayOf(data.settings), attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results }
  const go = (g: FlagGo) => {
    const el = document.getElementById(g) ?? document.getElementById('plan') // activity and tests are inside the path card now
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash')
  }
  // from the teacher's list: /s/<id>#missed (or #notes…) opens right at that block
  useEffect(() => {
    const g = window.location.hash.slice(1) as FlagGo
    if (g) setTimeout(() => go(g), 300)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-col gap-4">
      {/* 1 · exactly her path card: weeks open on a tap; “My results” and “My week” open the tests and her time/accuracy */}
      <div id="plan" className="scroll-mt-20">
        <ProgressPanel collapsible teacher input={prepInput} exam={examPlan(data.settings)} extra={{ logs: data.logs, games: data.games, workout: data.workout, customCount: data.custom.length, gap: readInfo(data.settings)?.tests !== 'en' }}
          teacherView={{
            // her numbers in the same cards she sees (the teacher's accuracy also opens the mistakes)
            activity: <Activity data={data} today={today} only="activity" />,
            source: { data: { attempts: data.attempts, workout: data.workout, logs: data.logs, games: data.games, marks: data.marks }, settings: data.settings, today, teacher: true },
            results: (
              <div className="flex flex-col gap-3">
                <OfficialPdfs data={data} />
                <button onClick={() => onTab('Результати тестів')} className="self-end text-xs font-bold underline">Усі результати тестів, внести результат →</button>
              </div>
            ),
          }} />
      </div>
      {/* 2 · her to-do; on the right her notes and her week in short (as on her Today) */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <PlanCard data={data} today={today} />
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
          <NotesCard data={data} onSaved={onSaved} />
          <WeekSummary stack title="Your week in short" s={weekSummary(prepInput, { logs: data.logs, games: data.games, workout: data.workout, customCount: data.custom.length, gap: readInfo(data.settings)?.tests !== 'en' }, snap.plan, 'teacher')} />
        </div>
      </div>
      {/* 3 · for the teacher */}
      <div className="mt-4 text-[11px] font-black uppercase tracking-wider text-muted">Для викладача</div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <Card className={snap.needsHelp ? 'border-orange' : ''}><HelpCard data={data} s={snap} today={today} /></Card>
        <div className="flex min-w-0 flex-col gap-4">
          <PullUpCard s={snap} data={data} />
        </div>
      </div>
    </div>
  )
}

/** “Підтягнути”: what the platform has put together for her right now — the same page she sees, as ready exercises
    with the time each takes. Every group opens: the words, or the tasks themselves (a tap shows her answer and the key). */
function PullUpCard({ s, data }: { s: Snapshot; data: StudentData }) {
  const { pull } = s
  const [open, setOpen] = useState<string | null>(null)
  const [review, setReview] = useState<ItemAttempt | null>(null)
  const last = useMemo(() => latestByItem(data.attempts), [data.attempts])
  const weekN = s.week?.n ?? 99
  // exactly the blocks she sees (lib/pullUp): the same names, counts and minutes
  const blocks = useMemo(() => pullUpBlocks(pull, data.attempts, (w) => w <= weekN), [pull, data.attempts, weekN])
  const total = blocks.reduce((m, b) => m + b.min, 0)
  if (!blocks.length) return null
  return (
    <Card className="scroll-mt-20 border border-matcha !bg-matcha/20">
      <div id="pullup" className="flex items-baseline justify-between gap-2">
        <div className="text-[11px] font-black uppercase tracking-wider text-muted">Підтягнути · сформовано для учня</div>
        <div className="text-sm font-black">≈ {total} хв</div>
      </div>
      <p className="mt-1 text-xs text-muted" lang="uk">Що вже пройдено, але не засвоєно — ті самі блоки, що бачить учень (назви, кількість, час). Це на вибір учня, у бали тижня не йде. До 5 слів звідси щодня додаються в картки, а після карток — 3 речення словотвору.</p>
      <ul className="mt-2 divide-y divide-line">
        {blocks.map((b) => (
          <li key={b.key}>
            <button onClick={() => setOpen(open === b.key ? null : b.key)} aria-expanded={open === b.key} className="flex w-full items-center gap-2 py-2 text-left text-sm">
              <span className="shrink-0">{b.icon}</span>
              <span className="min-w-0 flex-1 font-bold">{b.title} <span className="font-semibold text-muted">· {b.n} {b.unit}{b.rounds ? ' · по 10 за раз' : ''}{b.sets ? ` · ${b.sets.length} ${b.sets.length === 1 ? 'частина' : 'частини'}` : ''}</span></span>
              <span className="shrink-0 text-xs font-semibold text-muted">≈ {b.min} хв</span>
              <span className="shrink-0 text-muted">{open === b.key ? '▴' : '▾'}</span>
            </button>
            {open === b.key && b.words && <div className="flex flex-wrap gap-1 pb-2">{b.words.map((w) => <span key={w.id} className="rounded-full bg-matcha/40 px-2 py-0.5 text-xs font-semibold">{w.en}</span>)}</div>}
            {open === b.key && b.ids && (
              <div className="flex flex-wrap gap-1.5 pb-2">
                {b.ids.map((id) => {
                  const a = last.get(id)
                  if (!a) return null
                  const m = mcqById(id)
                  const label = m ? (m.passage?.title || m.audio?.title || m.stem.replace(/\*\*/g, '').split('\n')[0]).slice(0, 40) : id.replace(/^.*?-/, '')
                  return <button key={id} onClick={() => setReview(a)} className={`max-w-full truncate rounded-full px-2.5 py-1 text-xs font-semibold ${a.skipped ? 'border border-line' : 'bg-orange/25'}`} title="Відкрити: її відповідь і ключ">{label}</button>
                })}
              </div>
            )}
            {open === b.key && b.key === 'theory' && <ul className="flex flex-col gap-0.5 pb-2 text-xs">{pull.theory.map((t) => <li key={t.id}><span className={`mr-1.5 inline-grid h-5 w-5 place-items-center rounded-full text-[10px] font-black ${STATUS_UI[t.status].cls}`}>{STATUS_UI[t.status].icon}</span>W{t.week} · {t.title}</li>)}</ul>}
          </li>
        ))}
      </ul>
      {review && <ItemReview attempt={review} onClose={() => setReview(null)} />}
    </Card>
  )
}

/* One area (listening, reading, GAP, grammar): what to help with here, time, accuracy with the mistakes, texts done. */
type AreaKey = 'listening' | 'reading' | 'gap' | 'grammar' | 'wf'
const AREA_KEYS: Record<AreaKey, (k: string) => boolean> = {
  listening: (k) => k === 'en_listening',
  reading: (k) => k === 'en_long_text' || k === 'en_short_texts',
  gap: (k) => k.startsWith('gap_'),
  grammar: (k) => k.startsWith('grammar:') || k === 'en_gap_text' || k === 'en_sentence_gap',
  wf: (k) => k === 'en_word_formation',
}

/** Use of English as in the test: Grammar & vocabulary (gap texts, sentence gaps, grammar) and Word formation. */
function UseOfEnglish({ data, s, today }: { data: StudentData; s: Snapshot; today: string }) {
  const [part, setPart] = useState<'grammar' | 'wf'>('grammar')
  return (
    <div className="flex flex-col gap-4">
      <div className="inline-flex self-start rounded-full border border-line p-1 text-sm font-bold">
        {([['grammar', 'Grammar & vocabulary · 28–52'], ['wf', 'Word formation · 53–60']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setPart(k)} className={`rounded-full px-4 py-1.5 ${part === k ? 'bg-fg text-bg' : ''}`}>{l}</button>
        ))}
      </div>
      <AreaTab key={part} data={data} s={s} today={today} area={part} />
    </div>
  )
}

function AreaTab({ data, s, today, area }: { data: StudentData; s: Snapshot; today: string; area: AreaKey }) {
  const only = AREA_KEYS[area]
  const wStart = weekSoFar(today, data.settings.attempt2).start
  const t = timeSplit(data, wStart, today)
  const at = data.attempts.filter((a) => only(statKey(a.item_id)))
  // texts and recordings she worked on: one line each, with the score; a tap opens it
  const sets = [...at.reduce((m, a) => { const it = mcqById(a.item_id); if (!it?.set) return m; const r = m.get(it.set) ?? { it, day: a.day, ok: 0, n: 0, ids: new Set<string>() }; if (!r.ids.has(a.item_id)) { r.ids.add(a.item_id); r.n++; if (a.correct) r.ok++ } if (a.day > r.day) r.day = a.day; m.set(it.set, r); return m }, new Map<string, { it: McqItem; day: string; ok: number; n: number; ids: Set<string> }>()).values()].sort((a, b) => b.day.localeCompare(a.day))
  const minutes = area === 'reading' ? `${fmtMin(t.long.min + t.short.min)} · ${t.long.texts + t.short.texts} текстів` : `${at.filter((a) => a.day >= wStart).length} відповідей`
  return (
    <div className="flex flex-col gap-4">
      <div className="text-sm font-semibold text-muted">Цей тиждень: <b className="text-fg">{minutes}</b> · усього відповідей: {at.length}</div>
      <Card><HelpCard data={data} s={s} today={today} areas={area === 'gap' ? ['gap', 'strategy'] : area === 'grammar' ? ['grammar'] : area === 'wf' ? ['wf'] : [area, 'strategy']} plan={false} /></Card>
      {(area === 'listening' || area === 'reading') && <Card><TrapGrid attempts={at} all={data.attempts} /></Card>}
      {area === 'grammar' && <Card><TrapGrid attempts={at} all={data.attempts} section="uoe" /></Card>}
      {area === 'gap' && <><Card><TrapGrid attempts={at} all={data.attempts} section="gapv" /></Card><Card><TrapGrid attempts={at} all={data.attempts} section="gapa" /></Card><Card><TrapGrid attempts={at} all={data.attempts} /></Card></>}
      <Card><Accuracy data={data} only={only} title="Точність і помилки · весь курс" /></Card>
      {sets.length > 0 && (
        <Card>
          <div className="h-title text-lg">{area === 'listening' ? 'Записи' : 'Тексти'}, які робила · {sets.length}</div>
          <ul className="mt-2 divide-y divide-line text-sm">
            {sets.map((r) => (
              <li key={r.it.set}><Link to={`/train/drill/${r.it.type}?set=${encodeURIComponent(r.it.set!)}`} className="flex items-baseline justify-between gap-3 py-2 hover:underline">
                <span className="min-w-0 truncate"><b>{r.it.audio?.title || r.it.passage?.title || r.it.set}</b> <span className="text-xs text-muted">· W{r.it.week} · {fmtUa(r.day)}</span></span>
                <span className={`shrink-0 text-xs font-black ${r.ok / r.n < 0.6 ? 'text-accent' : ''}`}>{r.ok}/{r.n} →</span>
              </Link></li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}

function NotesCard({ data, onSaved }: { data: StudentData; onSaved: () => void }) {
  const all = readNotes(data.settings)
  const notes = [...all].filter((n) => n.from !== 't').sort((a, b) => Number(a.d) - Number(b.d) || Number(!!b.p) - Number(!!a.p))
  const mine = all.filter((n) => n.from === 't')
  const [busy, setBusy] = useState<string | null>(null)
  const [text, setText] = useState('')
  // a note from the teacher: the student sees it on her Today, marked “від викладача”
  const add = async () => {
    const t = text.trim(); if (!t) return
    setBusy('new')
    try { await writeNotesAsTeacher(data.settings, [{ id: crypto.randomUUID(), t, d: false, from: 't' }, ...all]); setText(''); onSaved() } finally { setBusy(null) }
  }
  const remove = async (id: string) => { setBusy(id); try { await writeNotesAsTeacher(data.settings, all.filter((n) => n.id !== id)); onSaved() } finally { setBusy(null) } }
  // the teacher can close a note (answered in a lesson); the student can reopen it and ask again
  const toggle = async (id: string) => {
    setBusy(id)
    try { await writeNotesAsTeacher(data.settings, all.map((n) => (n.id === id ? (n.d ? { ...n, d: false, by: undefined } : { ...n, d: true, p: false, by: 't' as const }) : n))); onSaved() } finally { setBusy(null) }
  }
  return (
    <Card tone="matcha" className="flex scroll-mt-20 flex-col">
      <div id="notes" className="h-title text-xl">My notes <span className="text-sm font-semibold opacity-70">· нотатки учня</span> · {notes.filter((n) => !n.d).length}</div>
      <p className="text-xs font-semibold opacity-70">Що учень записав собі: питання до вас, що перечитати. Відповіли на занятті — закрийте ✓ (учень може відкрити знову). Нижче можна залишити й свою нотатку — учень побачить її з позначкою «від викладача».</p>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void add() }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Нотатка для учня від вас…" className="min-w-0 flex-1 rounded-full border border-ink/20 bg-white/70 px-3 py-1.5 text-sm text-ink placeholder:text-ink/50" />
        <button disabled={busy === 'new'} className="shrink-0 rounded-full bg-ink px-3 py-1.5 text-sm font-bold text-white">{busy === 'new' ? '…' : '+ Додати'}</button>
      </form>
      {mine.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1.5 text-sm">
          {mine.map((n) => (
            <li key={n.id} className="flex items-start gap-2 rounded-xl bg-white/60 px-2.5 py-1.5">
              <span className="shrink-0 text-[10px] font-black uppercase tracking-wider opacity-60">від вас</span>
              <span className={`min-w-0 flex-1 font-semibold ${n.d ? 'line-through opacity-60' : ''}`}>{n.t}{n.d && <span className="ml-1 text-[11px] font-bold no-underline">· відмічено учнем ✓</span>}</span>
              <button onClick={() => void remove(n.id)} disabled={busy === n.id} aria-label="Видалити" className="text-xs font-bold opacity-50 hover:opacity-100">✕</button>
            </li>
          ))}
        </ul>
      )}
      {notes.length === 0 ? <p className="mt-3 text-sm opacity-70">Учень поки не записав нотаток.</p> : (
        <ul className="mt-3 flex flex-col gap-1.5 text-sm">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-2">
              <button onClick={() => void toggle(n.id)} disabled={busy === n.id} aria-label={n.d ? 'Відкрити знову' : 'Закрити'} title={n.d ? 'Відкрити знову' : 'Закрити — відповіли'}
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 border-ink text-[10px] font-black ${n.d ? 'bg-ink text-matcha' : 'hover:bg-ink/10'}`}>{busy === n.id ? '…' : n.d ? '✓' : ''}</button>
              <span className={n.d ? 'line-through opacity-50' : 'font-semibold'}>{n.p && !n.d ? '🚩 ' : ''}{n.t}{n.d && n.by === 't' ? <span className="ml-1 text-[11px] no-underline opacity-80">· закрито викладачем</span> : null}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export type WordFilter = 'all' | 'known' | 'learned' | 'not_yet' | 'new'
const WF_UI: Record<WordFilter, { l: string; cls: string }> = {
  all: { l: 'Усі', cls: 'bg-fg text-bg' },
  not_yet: { l: 'Not yet', cls: 'bg-orange text-ink' },
  learned: { l: 'Got it', cls: 'bg-matcha text-ink' },
  known: { l: 'Knew it', cls: 'bg-fg text-bg' },
  new: { l: 'New', cls: 'border border-line' },
}

/** The words themselves, by status and pack: what to check or practise in a lesson. */
function WordList({ data, today, filter, setFilter, pack, setPack }: { data: StudentData; today: string; filter: WordFilter; setFilter: (f: WordFilter) => void; pack: string; setPack: (p: string) => void }) {
  const [copied, setCopied] = useState(false)
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  // the weekly packs, her own words and the GAP maths stream (a set of its own)
  const words = [...wordsOf(planOf(data.settings).packs, data.custom), ...(readInfo(data.settings)?.tests === 'en' ? [] : MATH_WORDS.map(dictWord))]
  const isMath = (w: { id: string }) => MATH_IDS.has(w.id)
  const fails = new Map<string, number>()
  for (const l of data.logs) if (l.action === 'not_yet' || l.action === 'review_fail') fails.set(l.word_id, (fails.get(l.word_id) ?? 0) + 1)
  const inPack = words.filter((w) => pack === 'all' || (pack === 'maths' ? isMath(w) : !isMath(w) && String(w.pack) === pack))
  const is = (w: { id: string }, f: WordFilter) => f === 'all' || (map.get(w.id)?.status ?? 'new') === f
  const count = (f: WordFilter) => inPack.filter((w) => is(w, f)).length
  const rows = inPack.filter((w) => is(w, filter))
    .sort((a, b) => (fails.get(b.id) ?? 0) - (fails.get(a.id) ?? 0))
  const copy = async () => { try { await navigator.clipboard.writeText(rows.map((w) => `${w.en} — ${w.ua}`).join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ } }
  void today
  return (
    <Card className="scroll-mt-20 md:col-span-2" >
      <div id="wordlist" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="h-title text-xl">Words · {WF_UI[filter].l} · {rows.length}</div>
        <div className="flex min-w-0 items-center gap-2">
          <select className="field !min-h-9 min-w-0 flex-1 !py-1 text-sm sm:!w-auto sm:flex-none" value={pack} onChange={(e) => {
            // a filter that leaves the chosen set empty → show all its words
            const v = e.target.value; setPack(v)
            const ws = words.filter((w) => v === 'all' || (v === 'maths' ? isMath(w) : !isMath(w) && String(w.pack) === v))
            if (!ws.some((w) => is(w, filter))) setFilter('all')
          }}>
            <option value="all">Усі набори</option>
            {planOf(data.settings).packs.map((p) => <option key={p.pack} value={String(p.pack)}>Набір {p.pack} · {p.title}</option>)}
            <option value="maths">GAP maths · 2 на день</option>
            <option value="mine">Власні слова</option>
          </select>
          {rows.length > 0 && <button className="btn btn-dark !min-h-9 !py-1 text-sm" onClick={() => void copy()}>{copied ? 'Скопійовано ✓' : 'Копіювати'}</button>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(Object.keys(WF_UI) as WordFilter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1 text-xs font-bold ${filter === f ? WF_UI[f].cls + ' ring-2 ring-orange ring-offset-2 ring-offset-card' : 'border border-line'}`}>{WF_UI[f].l} · {count(f)}</button>
        ))}
      </div>
      {rows.length === 0 ? <p className="mt-3 text-sm text-muted">Порожньо.</p> : (
        // a phone scrolls the page itself (a list scrolling inside the page got stuck); a computer keeps the box
        <ul className="mt-3 divide-y divide-line text-sm md:max-h-[28rem] md:overflow-y-auto">
          {rows.map((w) => (
            <li key={w.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3 sm:py-1.5">
              <span className="min-w-0"><b>{w.en}</b> — {w.ua} <WordTags w={w} short className="ml-1 align-middle" /></span>
              <span className="text-xs font-semibold text-muted sm:shrink-0">{filter === 'all' && (() => { const st = (map.get(w.id)?.status ?? 'new') as WordFilter; return <span className={`mr-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-black ${WF_UI[st].cls}`}>{WF_UI[st].l}</span> })()}{fails.get(w.id) ? <span className="text-accent">забувала ×{fails.get(w.id)} · </span> : ''}{w.pack === 'mine' ? 'власне' : isMath(w) ? 'GAP maths' : `набір ${w.pack}`}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function WordsTab({ data, today, filter, setFilter, snap }: { data: StudentData; today: string; filter: WordFilter; setFilter: (f: WordFilter) => void; snap: Snapshot }) {
  const [pack, setPack] = useState('all')
  const pick = (p: string) => { setPack(p); setTimeout(() => document.getElementById('wordlist')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50) }
  const map = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const words = withDict(wordsOf(planOf(data.settings).packs, data.custom), map)
  const tricky = useMemo(() => {
    const cnt = new Map<string, number>()
    for (const l of data.logs) if (l.action === 'not_yet' || l.action === 'review_fail') cnt.set(l.word_id, (cnt.get(l.word_id) ?? 0) + 1)
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([id, n]) => ({ w: words.find((x) => x.id === id), n, p: map.get(id) })).filter((x) => x.w)
  }, [data.logs, words, map])

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <WordList data={data} today={today} filter={filter} setFilter={setFilter} pack={pack} setPack={setPack} />
      <DictCard data={data} />
      <Card className="md:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div className="h-title text-xl">Слова за наборами</div>
          <div className="flex flex-wrap gap-3 text-xs font-semibold text-muted">
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-fg" />Knew it</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-matcha" />Got it</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange" />Not yet</span>
            <span><span className="mr-1 inline-block h-2 w-2 rounded-full border border-line" />New</span>
          </div>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {[...planOf(data.settings).packs.map((p) => ({ key: String(p.pack), title: `${p.pack}. ${p.title}`, words: p.goal ? p.words.filter((w) => map.has(w.id)) : p.words })), { key: 'mine', title: 'Власні слова', words: words.filter((w) => w.pack === 'mine') }].map((row) => {
            const s = wordStats(row.words, map, today)
            if (row.key === 'mine' && !s.total) return null
            const touched = s.known + s.learned + s.notYet > 0
            return (
              <li key={row.key} className={`cursor-pointer py-3 hover:bg-grey-200/30 dark:hover:bg-ink-800/50 ${touched ? '' : 'opacity-50'}`} onClick={() => pick(row.key)}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-bold">{row.title}</span>
                  <span className="shrink-0 text-sm font-black tabular-nums">{s.ever}<span className="text-xs font-semibold text-muted">/{s.total}</span></span>
                </div>
                <div className="mt-1.5"><Bar parts={[{ value: s.known, color: 'var(--fg)' }, { value: s.learned, color: 'var(--color-matcha)' }, { value: s.notYet, color: 'var(--color-orange)' }, { value: s.fresh, color: 'transparent' }]} /></div>
                {touched && <div className="mt-1 text-xs font-semibold text-muted tabular-nums">Knew it {s.known} · Got it {s.learned} · <span className={s.notYet ? 'text-accent' : ''}>Not yet {s.notYet}</span> · New {s.fresh}</div>}
              </li>
            )
          })}
        </ul>
      </Card>
      <Card className="md:col-span-2"><HelpCard data={data} s={snap} today={today} areas={['words']} plan={false} /></Card>
      <Card className="md:col-span-2">
        <details>
          <summary className="cursor-pointer"><span className="h-title text-lg">Підтягнути · слова · {tricky.length}</span> <span className="text-xs text-muted">▾ розгорнути</span></summary>
          <p className="mt-1 text-xs text-muted">Слова, які найчастіше поверталися: ×N — скільки разів слово отримало «Not yet» (на картках) або «Forgot» (при повторенні).</p>
          {tricky.length === 0 ? <p className="mt-3 text-sm text-muted">Поки немає.</p> : (
            <ul className="mt-3 divide-y divide-line text-sm">
              {tricky.map(({ w, n, p }) => (
                <li key={w!.id} className="flex items-center justify-between gap-2 py-2"><span><b>{w!.en}</b> — {w!.ua}</span><span className="flex shrink-0 gap-2"><StatusPill p={p} /><Pill>×{n}</Pill></span></li>
              ))}
            </ul>
          )}
        </details>
      </Card>
      <NewWords data={data} span="md:col-span-2" />
    </div>
  )
}

function StatusPill({ p }: { p?: WordProgress }) {
  const st = p?.status ?? 'new'
  const l = { new: 'New', not_yet: 'Not yet', learned: 'Got it', known: 'Knew it' }[st]
  return <Pill tone={st === 'learned' ? 'matcha' : st === 'not_yet' ? 'orange' : 'line'}>{l}</Pill>
}

/** The questionnaire: what the student filled in; the teacher can correct it. */
function InfoCard({ data, onSaved }: { data: StudentData; onSaved: () => void }) {
  const info = readInfo(data.settings)
  const [mode, setMode] = useState<WorkMode | ''>(info?.mode ?? '')
  const [tests, setTests] = useState<Tests>(info?.tests ?? 'both')
  const [address, setAddress] = useState<'she' | 'he'>(info?.address ?? 'she')
  const [note, setNote] = useState(info?.teacherNote ?? '')
  const [att, setAtt] = useState<'1' | '2'>(String(info?.attempts ?? 2) as '1' | '2')
  const [wp, setWp] = useState<WordPlan>(wordPlan(data.settings))
  const [pace, setPace] = useState<string>(String(perDayOf(data.settings)))
  const [busy, setBusy] = useState(false)
  const changed = mode !== (info?.mode ?? '') || tests !== (info?.tests ?? 'both') || address !== (info?.address ?? 'she') || note !== (info?.teacherNote ?? '') || att !== String(info?.attempts ?? 2) || wp !== wordPlan(data.settings) || pace !== String(perDayOf(data.settings))
  const save = async () => {
    setBusy(true)
    try { await saveSettingsAsTeacher(withInfo(data.settings, { ...(info ?? {}), done: true, mode: mode || undefined, tests, address, attempts: att === '1' ? 1 : 2, wordPlan: wp, wordsPerDay: Number(pace) as 5 | 10 | 15, teacherNote: note.trim() || undefined })); onSaved() } finally { setBusy(false) }
  }
  const Seg = <T extends string>({ v, set, opts }: { v: T; set: (x: T) => void; opts: Array<[T, string]> }) => (
    <div className="flex flex-wrap gap-1.5">{opts.map(([k, l]) => <button key={k} onClick={() => set(k)} className={`rounded-full px-3 py-1 text-xs font-bold ${v === k ? 'bg-fg text-bg' : 'border border-line'}`}>{l}</button>)}</div>
  )
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="h-title text-xl">Анкета</div>
        <span className="text-xs font-semibold text-muted">{info?.at ? `заповнено ${fmtUa(info.at)}` : info ? 'заповнено викладачем' : 'учень ще не заповнював'}</span>
      </div>
      <div className="grid gap-3 text-sm sm:grid-cols-4">
        <div><div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Як готується</div><Seg v={mode as WorkMode} set={setMode} opts={[['self', MODE_UA.self], ['teacher', MODE_UA.teacher]]} /></div>
        <div><div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Тест</div><Seg v={tests} set={setTests} opts={[['en', 'English'], ['gap', 'GAP'], ['both', 'Обидва']]} /></div>
        <div><div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Звертання</div><Seg v={address} set={setAddress} opts={[['she', 'вона'], ['he', 'він']]} /></div>
        <div><div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Спроб</div><Seg v={att} set={setAtt} opts={[['1', 'одна'], ['2', 'дві']]} /></div>
      </div>
      <div className="text-sm">
        <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted">Набори слів</div>
        <Seg v={wp} set={setWp} opts={[['v1', 'Перші набори (Word formation у W1)'], ['v2', 'З бази слів: W1 — мова тесту, далі теми']]} />
        <div className="mb-1 mt-3 text-[11px] font-bold uppercase tracking-wider text-muted">Темп · нових слів на день</div>
        <Seg v={pace} set={setPace} opts={[['5', '5'], ['10', '10'], ['15', '15']]} />
        <p className="mt-1 text-xs text-muted">Нові учні отримують «з бази» самі. Перемикати варто лише на початку: вивчені слова лишаються, але набори тижнів стануть іншими.</p>
      </div>
      {info && (
        <ul className="text-sm text-muted">
          <li>Дата іспиту: <b className="text-fg">{info.dateKnown === false ? 'ще не знає' : `${fmtUa(data.settings.attempt1)}${(info.attempts ?? 2) === 2 ? ` · спроба 2: ${fmtUa(data.settings.attempt2)}` : ''}`}</b> <span className="text-xs">(змінити — вкладка «Програма»)</span></li>
          <li>Попередні спроби: <b className="text-fg">{info.prev === 'no' ? 'не складала' : info.prev === 'added' ? 'внесла результати (вкладка «Результати»)' : info.prev === 'later' ? 'складала, результати внесе пізніше' : '—'}</b></li>

        </ul>
      )}
      <div className="rounded-2xl bg-matcha-100 p-4 text-sm text-ink">
        <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">Коментар учня</div>
        <p className="mt-1 font-semibold">{info?.comment ? `«${info.comment}»` : 'Учень нічого не написав. Він може додати коментар у Settings → My questionnaire.'}</p>
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Ваша нотатка про учня (учень її не бачить)</span>
        <textarea className="field min-h-20" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Напр.: рівень B1, мета — 80-й перцентиль, мотивує результат" />
      </label>
      <button className="btn btn-dark self-start !min-h-9 text-sm" disabled={!changed || busy} onClick={() => void save()}>{busy ? '…' : 'Зберегти анкету'}</button>
    </Card>
  )
}

function ProgramTab({ data, sid, today, onSaved }: { data: StudentData; sid: string; today: string; onSaved: () => void }) {
  const weeks = getWeeks(data.settings.attempt2)
  const [a1, setA1] = useState(data.settings.attempt1)
  const [a2, setA2] = useState(data.settings.attempt2)
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2"><b>Attempt 1</b><input type="date" className="field !w-auto" value={a1} onChange={(e) => setA1(e.target.value)} /></label>
          <label className="flex items-center gap-2"><b>Attempt 2</b><input type="date" className="field !w-auto" value={a2} min={a1} onChange={(e) => setA2(e.target.value)} /></label>
        </div>
        <button className="btn btn-dark" disabled={(a1 === data.settings.attempt1 && a2 === data.settings.attempt2) || a2 <= a1} onClick={async () => { await saveSettingsAsTeacher({ ...data.settings, attempt1: a1, attempt2: a2 }); onSaved() }}>Зберегти дати</button>
      </Card>
      {weeks.map((w) => <WeekRow key={w.n} w={w} sid={sid} today={today} status={data.weeks.find((x) => x.week_n === w.n)} data={data} onSaved={onSaved} />)}
      <p className="text-xs text-muted">Майбутні тижні відкриваються учню автоматично в день початку. «Відкрити учню раніше» — відкриває весь матеріал тижня (слова, словотвір, граматику, завдання) вже зараз. Ви самі бачите все завжди — через меню «Тренажери».</p>
    </div>
  )
}

function WeekRow({ w, sid, today, status, data, onSaved }: { w: ReturnType<typeof getWeeks>[number]; sid: string; today: string; status?: StudentData['weeks'][number]; data: StudentData; onSaved: () => void }) {
  const [comment, setComment] = useState(status?.comment ?? '')
  const [saving, setSaving] = useState(false)
  const isNow = today >= w.start && today <= w.end
  const past = today > w.end
  const daysActive = new Set([...data.logs, ...data.games, ...data.attempts].map((x) => x.day).filter((d) => d >= w.start && d <= w.end)).size
  const len = daysBetween(w.start, w.end) + 1
  const pack = w.homework.pack ? planOf(data.settings).packs.find((p) => p.pack === w.homework.pack) : null
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  const packDone = pack ? pack.words.filter((x) => ['known', 'learned'].includes(map.get(x.id)?.status ?? '')).length : 0

  const save = async (patch: { done?: boolean; comment?: string; unlocked?: boolean }) => {
    setSaving(true)
    await saveWeekStatus({ student_id: sid, week_n: w.n, done: status?.done ?? false, comment: status?.comment ?? '', unlocked: status?.unlocked ?? false, updated_at: '', ...patch })
    setSaving(false); onSaved()
  }

  return (
    <Card tone={isNow ? 'orange' : status?.done ? 'matcha' : 'card'} className="grid gap-4 md:grid-cols-[1fr_1fr]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="h-title text-xl">{weekTitle(w, 'en')}</span>
          <span className="text-sm font-semibold opacity-75">{fmtUa(w.start)} – {fmtUa(w.end)}</span>
          {isNow && <Pill>зараз</Pill>}
          {status?.done && <Pill>пройдено ✓</Pill>}
          {!isNow && !past && w.phase === 1 && <Pill tone={status?.unlocked ? 'matcha' : 'line'}>{status?.unlocked ? 'відкрито раніше' : '🔒 для учня'}</Pill>}
        </div>
        <ul className="mt-2 space-y-0.5 text-sm">
          <li><b>Граматика:</b> {w.grammar.ua}</li>
          <li><b>Словотвір:</b> {w.wordBuilding.ua}</li>
          <li><b>Англ.:</b> {w.engSkill.ua} · <b>GAP:</b> {w.gapSkill.ua}</li>
          <li><b>Контрольна точка:</b> {w.checkpoint.ua}</li>
        </ul>
        {(isNow || past) && (
          <div className="mt-2 text-sm font-semibold">Активних днів: {daysActive}/{len}{pack && <> · набір {pack.pack}: {packDone}/{pack.words.length} слів</>}</div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-xs font-bold uppercase tracking-wider opacity-70">Коментар (учень бачить його на «Today»)</label>
        <textarea className="field hand min-h-16 !text-xl" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Напр.: «Супер тиждень! Фокус — прийменники»" />
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-dark !min-h-9 text-sm" disabled={saving || comment === (status?.comment ?? '')} onClick={() => void save({ comment })}>Зберегти коментар</button>
          <button className="btn btn-ghost !min-h-9 text-sm" disabled={saving} onClick={() => void save({ done: !status?.done })}>{status?.done ? 'Зняти позначку' : 'Позначити пройденим'}</button>
          {!isNow && !past && w.phase === 1 && (
            <button className={`btn !min-h-9 text-sm ${status?.unlocked ? 'btn-ghost' : 'btn-matcha'}`} disabled={saving} onClick={() => void save({ unlocked: !status?.unlocked })}>{status?.unlocked ? 'Закрити до дати' : 'Відкрити учню раніше'}</button>
          )}
        </div>
      </div>
    </Card>
  )
}

/** Words the student added herself — material for lessons. */
function NewWords({ data, limit, span }: { data: StudentData; limit?: number; span: string }) {
  const [copied, setCopied] = useState(false)
  const map = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const fails = useMemo(() => {
    const m = new Map<string, number>()
    for (const l of data.logs) if (l.action === 'not_yet' || l.action === 'review_fail') m.set(l.word_id, (m.get(l.word_id) ?? 0) + 1)
    return m
  }, [data.logs])
  const all = [...data.custom].filter((c) => !c.deleted).sort((a, b) => b.created_at.localeCompare(a.created_at))
  const list = limit ? all.slice(0, limit) : all
  const copy = async () => {
    const txt = all.map((c) => `${c.en} — ${c.ua}${c.example ? `\n   ${c.example}` : ''}`).join('\n')
    try { await navigator.clipboard.writeText(txt); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }
  return (
    <Card tone="matcha" className={span}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="h-title text-xl">Нові слова від учня · {all.length}</div>
          <p className="text-xs font-semibold opacity-70">Слова, які учень сам додав (з текстів, аудіо, пояснень). Речення: звідки слово. Можна взяти на урок.</p>
        </div>
        {all.length > 0 && <button className="btn btn-dark !min-h-9 !py-1 text-sm" onClick={() => void copy()}>{copied ? 'Скопійовано ✓' : 'Копіювати список'}</button>}
      </div>
      {all.length === 0 ? <p className="mt-3 text-sm opacity-70">Поки немає.</p> : (
        <ul className="mt-3 divide-y divide-ink/15 text-sm">
          {list.map((c) => {
            const f = fails.get(`c-${c.id}`) ?? 0
            return (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
                <div className="min-w-0">
                  <b>{c.en}</b> — {c.ua} <span className="text-xs opacity-60">· {fmtUa(c.created_at.slice(0, 10))}</span>
                  {c.example && <div className="text-xs italic opacity-70">{c.example}</div>}
                </div>
                <span className="flex shrink-0 gap-1.5"><StatusPill p={map.get(`c-${c.id}`)} />{f > 0 && <Pill>забувала ×{f}</Pill>}</span>
              </li>
            )
          })}
        </ul>
      )}
      {limit && all.length > limit && <p className="mt-2 text-xs font-semibold opacity-70">Ще {all.length - limit} — у вкладці «Слова».</p>}
    </Card>
  )
}

/** Theory: does she read it, and how does she rate her own understanding. */
function TheoryCard({ data, today }: { data: StudentData; today: string }) {
  const [all, setAll] = useState(false)
  const a = openWeeks(today, data.settings.attempt2, data.weeks)
  const isOpen = (w: number) => isWeekOpen(w, a)
  const sum = theorySummary(data.marks, isOpen)
  const marks = new Map(data.marks.map((m) => [m.topic, m]))
  const n = sum.open.length || 1
  const chip = (t: TheoryTopic, cls: string) => <Link key={t.id} to={t.to} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{t.title}</Link>
  const Group = ({ title, list, cls }: { title: string; list: TheoryTopic[]; cls: string }) => list.length ? (
    <div><div className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">{title} · {list.length}</div><div className="flex flex-wrap gap-1.5">{list.map((t) => chip(t, cls))}</div></div>
  ) : null
  return (
    <Card className="flex scroll-mt-20 flex-col gap-4 md:col-span-3">
      <div id="theory" className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="h-title text-xl">Теорія і секретики</div>
          <p className="text-xs text-muted">Чи читає теорію і як сама оцінює розуміння. Рахуються лише теми, що вже відкриті учню.</p>
        </div>
        <div className="flex gap-5 text-center">
          <div><div className="h-display text-3xl">{sum.read.length}<span className="text-muted">/{sum.open.length}</span></div><div className="text-[11px] font-bold uppercase">прочитано</div></div>
          <div><div className="h-display text-3xl text-orange-700 dark:text-[#ff7a4a]">{sum.lost.length + sum.review.length}</div><div className="text-[11px] font-bold uppercase">складно</div></div>
        </div>
      </div>
      {!data.marksReady && <p className="rounded-2xl bg-orange-100 p-3 text-sm font-semibold text-ink">Таблиця відміток ще не створена: запустіть у Supabase SQL з файлу supabase/migrations/003_theory.sql.</p>}
      <Bar parts={[
        { value: sum.got.length, color: 'var(--color-matcha)' },
        { value: sum.review.length, color: 'var(--color-orange)' },
        { value: sum.lost.length, color: 'var(--color-orange-700)' },
        { value: sum.unmarked.length, color: 'var(--color-grey-300)' },
        { value: n - sum.read.length, color: 'transparent' },
      ]} />
      <div className="flex flex-wrap gap-4 text-xs font-semibold text-muted">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-matcha" />зрозуміла · {sum.got.length}</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange" />треба повторити · {sum.review.length}</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-orange-700" />не розуміє · {sum.lost.length}</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-grey-300" />прочитала без відмітки · {sum.unmarked.length}</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full border border-line" />не відкривала · {sum.unread.length}</span>
      </div>
      <Group title="Не розуміє — варто розібрати на уроці" list={sum.lost} cls="bg-orange-700 text-white" />
      <Group title="Треба повторити" list={sum.review} cls="bg-orange text-ink" />
      <Group title="Ще не відкривала" list={sum.unread} cls="border border-line" />
      <button className="self-start text-sm font-bold underline" onClick={() => setAll(!all)}>{all ? 'Сховати таблицю' : 'Усі теми: перегляди й дати'}</button>
      {all && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="py-2">Week</th><th>Тема</th><th>Відмітка</th><th>Переглядів</th><th>Останній раз</th></tr></thead>
            <tbody className="divide-y divide-line">
              {theoryTopics().map((t) => {
                const m = marks.get(t.id)
                const st = m?.status ? STATUS_UI[m.status] : null
                return (
                  <tr key={t.id} className={isOpen(t.week) ? '' : 'opacity-40'}>
                    <td className="py-2">{t.week}</td>
                    <td><b>{t.title}</b> <span className="text-xs text-muted">{t.kind === 'secret' ? 'секретик' : t.kind === 'wf' ? 'словотвір' : 'граматика'}</span></td>
                    <td>{st ? <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${st.cls}`}>{st.icon} {st.ua}</span> : <span className="text-xs text-muted">{isOpen(t.week) ? '—' : 'ще закрита'}</span>}</td>
                    <td>{m?.views ?? 0}</td>
                    <td className="text-xs">{m?.last_seen ? fmtUa(m.last_seen.slice(0, 10)) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

/** Words she marked “Know it”: they leave the rotation, so check them in a lesson (passive vs active vocabulary). */

/* ───────── Reset results / remove the student — always asked twice ───────── */

type Danger = 'reset' | 'remove'
const DANGER: Record<Danger, { title: string; what: string[]; button: string }> = {
  reset: {
    title: 'Обнулити результати',
    what: ['Видаляться: прогрес слів і карток, усі відповіді у вправах, ігри, власні слова учня, результати тестів, статуси тижнів, відмітки в теорії.',
      'Лишаться: акаунт учня, його ім’я, дати іспитів. Учень почне з нуля, ніби вперше.',
      'Повернути видалене не можна.'],
    button: 'Обнулити назавжди',
  },
  remove: {
    title: 'Видалити учня',
    what: ['Усі результати учня видаляться (як при обнуленні), і учень зникне з вашого списку.',
      'Акаунт учня (email і пароль) лишиться, але доступ до завдань закриється: учень знову з’явиться в «Нових заявках». Якщо приймете — почне з нуля.',
      'Повернути видалене не можна.'],
    button: 'Видалити назавжди',
  },
}

function ManageStudent({ sid, name, onReset }: { sid: string; name: string; onReset: () => void }) {
  const [danger, setDanger] = useState<Danger | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState('')
  const nav = useNavigate()
  const who = name || 'учень'
  const close = () => { setDanger(null); setStep(1); setTyped(''); setErr('') }
  const run = async () => {
    if (!danger) return
    setBusy(true); setErr('')
    try {
      if (danger === 'reset') { await resetStudentAsTeacher(sid); close(); setDone('Результати обнулено.'); onReset() }
      else { await removeStudentAsTeacher(sid); close(); nav('/') }
    } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  const d = danger ? DANGER[danger] : null
  const nameOk = typed.trim().toLowerCase() === who.trim().toLowerCase()
  return (
    <Card tone="line" className="mt-6">
      <div className="h-title text-lg">Керування учнем</div>
      <p className="text-xs text-muted">Обидві дії незворотні, тому застосунок перепитає двічі.</p>
      {done && <p className="mt-2 text-sm font-bold">✓ {done}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-ghost !min-h-10 text-sm" onClick={() => { setDone(''); setDanger('reset') }}>Обнулити результати</button>
        <button className="btn !min-h-10 border-2 border-orange-700 text-sm text-orange-700 dark:border-[#ff7a4a] dark:text-[#ff7a4a]" onClick={() => { setDone(''); setDanger('remove') }}>Видалити учня</button>
      </div>

      {d && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 backdrop-blur-md md:items-center" onClick={close}>
          <div className="pop w-full max-w-md overflow-hidden rounded-3xl bg-bg shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog">
            <div className="flex items-center justify-between gap-3 bg-orange-700 px-5 py-3 text-white">
              <div><div className="text-[11px] font-bold uppercase tracking-wider opacity-80">Крок {step} з 2</div><div className="h-title text-xl">{d.title}: {who}</div></div>
              <button onClick={close} aria-label="Закрити" className="grid h-9 w-9 place-items-center rounded-full bg-black/15 text-lg">✕</button>
            </div>
            <div className="flex flex-col gap-3 px-5 py-5 text-sm">
              {step === 1 ? (
                <>
                  <ul className="flex flex-col gap-2">{d.what.map((t) => <li key={t} className="font-semibold">• {t}</li>)}</ul>
                  <div className="mt-2 flex justify-end gap-2">
                    <button className="btn btn-ghost" onClick={close}>Скасувати</button>
                    <button className="btn btn-dark" onClick={() => setStep(2)}>Так, продовжити</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-semibold">Щоб підтвердити, впишіть ім’я учня: <b>{who}</b></p>
                  <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus placeholder={who} />
                  {err && <p className="text-xs font-bold text-orange-700 dark:text-[#ff7a4a]">{err}</p>}
                  <div className="mt-2 flex justify-end gap-2">
                    <button className="btn btn-ghost" onClick={close}>Скасувати</button>
                    <button className="btn bg-orange-700 text-white disabled:opacity-40" disabled={!nameOk || busy} onClick={() => void run()}>{busy ? '…' : d.button}</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </Card>
  )
}
