import { useEffect, useMemo, useState } from 'react'
import { BackLink } from '../../ui/Back'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useToday } from '../../lib/hooks'
import { addDays, fmtEn, fmtUa, daysBetween } from '../../lib/dates'
import { currentWeek, getWeeks, nextExam, weekTitle } from '../../lib/program'
import { allWords, PACKS } from '../../lib/words'
import { wordStats, paceInfo, streakOf, newWordsOn } from '../../lib/stats'
import { saveSettingsAsTeacher, saveWeekStatus, resetStudentAsTeacher, removeStudentAsTeacher } from '../../lib/repo'
import { openWeeks, isWeekOpen } from '../../lib/access'
import { snapshot, type FlagGo } from './snapshot'
import Activity from './Activity'
import WeekScoreView from '../../ui/WeekScore'
import { studentStatus, STATUS_DOT, STATUS_LABEL } from '../../lib/status'
import { weekScore } from '../../lib/weekScore'
import { readInfo, withInfo, MODE_UA, TESTS_UA, type Tests, type WorkMode } from '../../lib/info'
import { CoursePath, Flags } from './SnapshotUI'
import WeekSummary from '../../ui/WeekSummary'
import { weekSummary } from '../../lib/summary'
import { preparation, mockAverages } from '../../lib/readiness'
import { MockScores } from '../../ui/Readiness'
import { readNotes } from '../../lib/notes'
import { theorySummary, theoryTopics, STATUS_UI, type TheoryTopic } from '../../lib/theory'
import { Bar, Card, Pill, Stat } from '../../ui/kit'
import { useStudentData, type StudentData } from './useStudentData'
import Results from './Results'
import Practice from './Practice'
import type { WordProgress } from '../../lib/types'

const TABS = ['Огляд', 'Вправи', 'Слова', 'Програма', 'Анкета', 'Результати'] as const
type Tab = (typeof TABS)[number]

export default function StudentDetail() {
  const { id = '' } = useParams()
  const { data, loading, error, reload } = useStudentData(id)
  const [tab, setTab] = useState<Tab>(() => (new URLSearchParams(window.location.search).get('tab') === 'mistakes' ? 'Вправи' : 'Огляд'))
  const [wordFilter, setWordFilter] = useState<WordFilter>('not_yet')
  const openTab = (t: Tab) => { setTab(t); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const today = useToday()

  if (error) return <Card tone="line">Помилка завантаження: {error} <button className="btn btn-ghost ml-3" onClick={() => void reload()}>Ще раз</button></Card>
  if (!data) return <div className="text-muted">{loading ? 'Завантаження…' : ''}</div>

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <BackLink fallback="/" />
        <button className="btn btn-ghost !min-h-9 text-sm" onClick={() => void reload()} disabled={loading}>{loading ? 'Оновлюю…' : '↻ Оновити'}</button>
      </div>
      <Header data={data} today={today} />
      <div className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:px-0">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${tab === t ? 'bg-fg text-bg' : 'border border-line'}`}>{t}</button>
        ))}
      </div>
      {tab === 'Огляд' && <Overview data={data} today={today} onTab={openTab} onWords={(f) => { setWordFilter(f); openTab('Слова') }} />}
      {tab === 'Вправи' && <Practice data={data} today={today} />}
      {tab === 'Слова' && <WordsTab data={data} today={today} filter={wordFilter} setFilter={setWordFilter} />}
      {tab === 'Програма' && <><ProgramTab data={data} sid={id} today={today} onSaved={reload} /><ManageStudent sid={id} name={data.name} onReset={reload} /></>}
      {tab === 'Анкета' && <InfoCard data={data} onSaved={reload} />}
      {tab === 'Результати' && <Results data={data} sid={id} onSaved={reload} />}
    </div>
  )
}

function Header({ data, today }: { data: StudentData; today: string }) {
  const words = allWords(data.custom)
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
        {(() => {
          // the same status as in the list of students
          const sn = snapshot(data, today)
          const pin = { today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results }
          const st = studentStatus({ ws: weekScore(pin, data.logs, data.games), lastActive: sn.last, today, missed: sn.missed.length })
          return <div className="mt-2 flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${STATUS_DOT[st.key]}`} /><span className={STATUS_LABEL[st.key]}>{st.ua}</span>{st.reason && <span className="text-xs text-muted">· {st.reason}</span>}</div>
        })()}
        <p className="mt-2 text-sm text-muted">{last ? `Остання активність: ${new Date(last).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' })}` : 'Ще не займалася'}</p>
      </div>
      <div className="grid grid-cols-3 gap-3 md:gap-8">
        <HeadStat value={streak} label="днів поспіль" />
        <HeadStat value={<>{s.known + s.learned}<span className="text-base text-muted md:text-xl">/{s.total}</span></>} label="слів пройдено" />
        <HeadStat value={exam?.days ?? '—'} label={exam ? `днів до спроби ${exam.n}` : 'спроби завершено'} />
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

function Overview({ data, today, onTab, onWords }: { data: StudentData; today: string; onTab: (t: Tab) => void; onWords: (f: WordFilter) => void }) {
  const words = allWords(data.custom)
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  const s = wordStats(words, map, today)
  const { pace, goal } = paceInfo(s, today)
  const snap = snapshot(data, today)
  const prepInput = { today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results }
  const go = (g: FlagGo) => {
    if (g === 'mistakes') { onTab('Вправи'); return }
    const el = document.getElementById(g)
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    // show where she landed: a short orange glow around the block
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash')
  }
  // from the teacher's list: /s/<id>#missed (or #theory, #notes…) opens right at that block
  useEffect(() => {
    const g = window.location.hash.slice(1) as FlagGo
    if (g) setTimeout(() => go(g), 300)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card tone="ink" className="scroll-mt-20 md:col-span-2">
        <div id="plan" className="text-[11px] font-bold uppercase tracking-wider opacity-60">Path to {fmtEn(data.settings.attempt1)}</div>
        <div className="mt-3"><WeekScoreView s={weekScore(prepInput, data.logs, data.games)} tone="dark" teacher /></div>
        <div className="mt-5 border-t border-bg/15 pt-4"><CoursePath s={snap} prep={preparation(prepInput)} /></div>
      </Card>
      <NotesCard data={data} />
      <Card className={`${snap.needsHelp ? 'border-orange' : ''}`}>
        <div className="text-[11px] font-bold uppercase tracking-wider text-muted">З чим допомогти</div>
        <div className="mt-3"><Flags flags={snap.flags} onGo={go} /></div>
        {snap.openMistakes.length > 0 && <p className="mt-3 text-xs text-muted"><b>Невиправлені помилки</b> — завдання цього тижня з помилкою чи пропуском, на які вона ще жодного разу не відповіла правильно. Вони чекають у неї в Library → <i>Growth points</i>: коли відповість правильно, помилка зникне зі списку.</p>}
      </Card>
      <div className="flex flex-col gap-3 md:col-span-2">
        <MockScores m={mockAverages(data.results)} who="teacher" />
        <button onClick={() => onTab('Результати')} className="self-end text-xs font-bold underline">Внести результат або змінити — вкладка «Результати» →</button>
      </div>
      <div className="md:col-span-3"><WeekSummary title="Your week in short" s={weekSummary({ today, attempt1: data.settings.attempt1, attempt2: data.settings.attempt2, attempts: data.attempts, progress: new Map(data.progress.map((p) => [p.word_id, p])), marks: new Map(data.marks.map((m) => [m.topic, m])), results: data.results }, { logs: data.logs, games: data.games, customCount: data.custom.length, gap: readInfo(data.settings)?.tests !== 'en' }, snap.plan, 'teacher')} /></div>
      <Activity data={data} today={today} />
      <Card className="flex flex-col gap-3">
        <div className="h-title text-xl">Слова</div>
        <Bar parts={[
          { value: s.known, color: 'var(--fg)' }, { value: s.learned, color: 'var(--color-matcha)' },
          { value: s.notYet, color: 'var(--color-orange)' }, { value: s.fresh, color: 'transparent' },
        ]} />
        <ul className="space-y-0.5 text-sm font-semibold">
          {([['known', 'Knew it', s.known], ['learned', 'Got it', s.learned], ['not_yet', 'Not yet', s.notYet], ['new', 'New', s.fresh]] as const).map(([f, l, n]) => (
            <li key={f}><button onClick={() => onWords(f)} className="-mx-2 flex w-[calc(100%+1rem)] justify-between rounded-lg px-2 py-0.5 hover:bg-grey-200/50 dark:hover:bg-ink-800"><span className="underline decoration-line underline-offset-4">{l}</span><b>{n} →</b></button></li>
          ))}
          <li className="flex justify-between py-0.5"><span>На повторення сьогодні</span><b>{s.due}</b></li>
        </ul>
        <div className="rule pt-3 text-sm">Темп: <b>≈ {pace ? pace.toFixed(1) : '—'} слів/день</b> до 29.01 (мета {goal}/день)</div>
        <div className="text-sm">Нових сьогодні: <b>{newWordsOn(data.logs, today)}</b> · ігор сьогодні: <b>{data.games.filter((g) => g.day === today).length}</b></div>
      </Card>
      <TheoryCard data={data} today={today} />
      <NewWords data={data} limit={8} span="md:col-span-3" />
      <Card tone="line" className="md:col-span-3">
        <div className="h-title text-lg">Вправи</div>
        <p className="mt-1 text-sm">Відповідей усього: <b>{data.attempts.length}</b> · сьогодні: <b>{data.attempts.filter((a) => a.day === today).length}</b>. Точність за типами й журнал помилок — у вкладці «Вправи».</p>
      </Card>
    </div>
  )
}

function NotesCard({ data }: { data: StudentData }) {
  const notes = [...readNotes(data.settings)].sort((a, b) => Number(a.d) - Number(b.d) || Number(!!b.p) - Number(!!a.p))
  return (
    <Card tone="matcha" className="flex scroll-mt-20 flex-col">
      <div id="notes" className="h-title text-xl">My notes <span className="text-sm font-semibold opacity-70">· нотатки учня</span> · {notes.filter((n) => !n.d).length}</div>
      <p className="text-xs font-semibold opacity-70">Що учень записав собі в to-do: питання до вас, що перечитати.</p>
      {notes.length === 0 ? <p className="mt-3 text-sm opacity-70">Поки немає нотаток.</p> : (
        <ul className="mt-3 flex flex-col gap-1.5 text-sm">
          {notes.map((n) => <li key={n.id} className={n.d ? 'line-through opacity-50' : 'font-semibold'}>{n.d ? '✓' : n.p ? '🚩' : '•'} {n.t}</li>)}
        </ul>
      )}
    </Card>
  )
}

export type WordFilter = 'known' | 'learned' | 'not_yet' | 'new'
const WF_UI: Record<WordFilter, { l: string; cls: string }> = {
  not_yet: { l: 'Not yet', cls: 'bg-orange text-ink' },
  learned: { l: 'Got it', cls: 'bg-matcha text-ink' },
  known: { l: 'Knew it', cls: 'bg-fg text-bg' },
  new: { l: 'New', cls: 'border border-line' },
}

/** The words themselves, by status and pack: what to check or practise in a lesson. */
function WordList({ data, today, filter, setFilter, pack, setPack }: { data: StudentData; today: string; filter: WordFilter; setFilter: (f: WordFilter) => void; pack: string; setPack: (p: string) => void }) {
  const [copied, setCopied] = useState(false)
  const map = new Map(data.progress.map((p) => [p.word_id, p]))
  const words = allWords(data.custom)
  const fails = new Map<string, number>()
  for (const l of data.logs) if (l.action === 'not_yet' || l.action === 'review_fail') fails.set(l.word_id, (fails.get(l.word_id) ?? 0) + 1)
  const inPack = words.filter((w) => pack === 'all' || String(w.pack) === pack)
  const count = (f: WordFilter) => inPack.filter((w) => (map.get(w.id)?.status ?? 'new') === f).length
  const rows = inPack.filter((w) => (map.get(w.id)?.status ?? 'new') === filter)
    .sort((a, b) => (fails.get(b.id) ?? 0) - (fails.get(a.id) ?? 0))
  const copy = async () => { try { await navigator.clipboard.writeText(rows.map((w) => `${w.en} — ${w.ua}`).join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ } }
  void today
  return (
    <Card className="scroll-mt-20 md:col-span-2" >
      <div id="wordlist" className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-title text-xl">Words · {WF_UI[filter].l} · {rows.length}</div>
        <div className="flex flex-wrap items-center gap-2">
          <select className="field !min-h-9 !w-auto !py-1 text-sm" value={pack} onChange={(e) => setPack(e.target.value)}>
            <option value="all">Усі набори</option>
            {PACKS.map((p) => <option key={p.pack} value={String(p.pack)}>Набір {p.pack} · {p.title}</option>)}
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
        <ul className="mt-3 max-h-[28rem] divide-y divide-line overflow-y-auto text-sm">
          {rows.map((w) => (
            <li key={w.id} className="flex items-baseline justify-between gap-3 py-1.5">
              <span className="min-w-0"><b>{w.en}</b> — {w.ua}</span>
              <span className="shrink-0 text-xs font-semibold text-muted">{fails.get(w.id) ? <span className="text-accent">забувала ×{fails.get(w.id)} · </span> : ''}{w.pack === 'mine' ? 'власне' : `набір ${w.pack}`}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function WordsTab({ data, today, filter, setFilter }: { data: StudentData; today: string; filter: WordFilter; setFilter: (f: WordFilter) => void }) {
  const [pack, setPack] = useState('all')
  const pick = (p: string) => { setPack(p); setTimeout(() => document.getElementById('wordlist')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50) }
  const map = useMemo(() => new Map(data.progress.map((p) => [p.word_id, p])), [data.progress])
  const words = allWords(data.custom)
  const tricky = useMemo(() => {
    const cnt = new Map<string, number>()
    for (const l of data.logs) if (l.action === 'not_yet' || l.action === 'review_fail') cnt.set(l.word_id, (cnt.get(l.word_id) ?? 0) + 1)
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
      .map(([id, n]) => ({ w: words.find((x) => x.id === id), n, p: map.get(id) })).filter((x) => x.w)
  }, [data.logs, words, map])

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <WordList data={data} today={today} filter={filter} setFilter={setFilter} pack={pack} setPack={setPack} />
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
          {[...PACKS.map((p) => ({ key: String(p.pack), title: `${p.pack}. ${p.title}`, words: p.words })), { key: 'mine', title: 'Власні слова', words: words.filter((w) => w.pack === 'mine') }].map((row) => {
            const s = wordStats(row.words, map, today)
            if (row.key === 'mine' && !s.total) return null
            const touched = s.known + s.learned + s.notYet > 0
            return (
              <li key={row.key} className={`cursor-pointer py-3 hover:bg-grey-200/30 dark:hover:bg-ink-800/50 ${touched ? '' : 'opacity-50'}`} onClick={() => pick(row.key)}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-bold">{row.title}</span>
                  <span className="shrink-0 text-sm font-black tabular-nums">{s.known + s.learned}<span className="text-xs font-semibold text-muted">/{s.total}</span></span>
                </div>
                <div className="mt-1.5"><Bar parts={[{ value: s.known, color: 'var(--fg)' }, { value: s.learned, color: 'var(--color-matcha)' }, { value: s.notYet, color: 'var(--color-orange)' }, { value: s.fresh, color: 'transparent' }]} /></div>
                {touched && <div className="mt-1 text-xs font-semibold text-muted tabular-nums">Knew it {s.known} · Got it {s.learned} · <span className={s.notYet ? 'text-accent' : ''}>Not yet {s.notYet}</span> · New {s.fresh}</div>}
              </li>
            )
          })}
        </ul>
      </Card>
      <Card>
        <div className="h-title text-lg">Точки росту</div>
        <p className="text-xs text-muted">Слова, на яких найчастіше «Not yet» / «Forgot»</p>
        {tricky.length === 0 ? <p className="mt-3 text-sm text-muted">Поки немає.</p> : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {tricky.map(({ w, n, p }) => (
              <li key={w!.id} className="flex items-center justify-between gap-2 py-2"><span><b>{w!.en}</b> — {w!.ua}</span><span className="flex shrink-0 gap-2"><StatusPill p={p} /><Pill>×{n}</Pill></span></li>
            ))}
          </ul>
        )}
      </Card>
      <NewWords data={data} span="md:col-span-2" />
      <KnownWords data={data} words={words} />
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
  const [busy, setBusy] = useState(false)
  const changed = mode !== (info?.mode ?? '') || tests !== (info?.tests ?? 'both') || address !== (info?.address ?? 'she') || note !== (info?.teacherNote ?? '') || att !== String(info?.attempts ?? 2)
  const save = async () => {
    setBusy(true)
    try { await saveSettingsAsTeacher(withInfo(data.settings, { ...(info ?? {}), done: true, mode: mode || undefined, tests, address, attempts: att === '1' ? 1 : 2, teacherNote: note.trim() || undefined })); onSaved() } finally { setBusy(false) }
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
  const pack = w.homework.pack ? PACKS.find((p) => p.pack === w.homework.pack) : null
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
function KnownWords({ data, words }: { data: StudentData; words: ReturnType<typeof allWords> }) {
  const [copied, setCopied] = useState(false)
  const [pack, setPack] = useState<string>('all')
  const byId = new Map(words.map((w) => [w.id, w]))
  const knowDay = new Map<string, string>()
  for (const l of data.logs) if (l.action === 'know') knowDay.set(l.word_id, l.day)
  const rows = data.progress.filter((p) => p.status === 'known' && byId.has(p.word_id))
    .map((p) => ({ w: byId.get(p.word_id)!, day: knowDay.get(p.word_id) ?? p.updated_at.slice(0, 10) }))
    .filter((r) => pack === 'all' || String(r.w.pack) === pack)
    .sort((a, b) => b.day.localeCompare(a.day))
  const packs = [...new Set(data.progress.filter((p) => p.status === 'known').map((p) => byId.get(p.word_id)?.pack).filter((x) => x != null).map(String))]
  const copy = async () => {
    try { await navigator.clipboard.writeText(rows.map((r) => `${r.w.en} — ${r.w.ua}`).join('\n')); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }
  return (
    <Card className="md:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="h-title text-xl">Позначила «Знаю» · {rows.length}</div>
          <p className="text-xs text-muted">Ці слова більше не показуються в картках. Перевірте на уроці, чи вона справді їх знає активно, а не лише впізнає.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {packs.length > 1 && (
            <select className="field !min-h-9 !py-1 text-sm" value={pack} onChange={(e) => setPack(e.target.value)}>
              <option value="all">Усі набори</option>
              {packs.map((p) => <option key={p} value={p}>{p === 'mine' ? 'Власні' : `Набір ${p}`}</option>)}
            </select>
          )}
          {rows.length > 0 && <button className="btn btn-dark !min-h-9 !py-1 text-sm" onClick={() => void copy()}>{copied ? 'Скопійовано ✓' : 'Копіювати для перевірки'}</button>}
        </div>
      </div>
      {rows.length === 0 ? <p className="mt-3 text-sm text-muted">Поки немає.</p> : (
        <div className="mt-3 max-h-96 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card"><tr className="text-left text-xs uppercase tracking-wider text-muted"><th className="py-2">Слово</th><th>Переклад</th><th>Набір</th><th>Коли</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map(({ w, day }) => (
                <tr key={w.id}><td className="py-2 font-bold">{w.en}</td><td>{w.ua}</td><td className="text-xs">{w.pack === 'mine' ? 'власне' : w.pack}</td><td className="text-xs">{fmtUa(day)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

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
