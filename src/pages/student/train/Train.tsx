import { withRetiredCredit } from '../../../lib/retired'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { readInfo } from '../../../lib/info'
import { BackLink } from '../../../ui/Back'
import { useSession } from '../../../app/session'
import { useAccess, useAttempts, useSettings, useTheoryMarks, useToday } from '../../../lib/hooks'
import { theoryTopics, secretsTotal, STATUS_UI } from '../../../lib/theory'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { GRAMMAR } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType, reviewMcq, reviewWf } from '../../../lib/items'
import { latestByItem, growthPoints } from '../../../lib/practice'
import { currentWeek } from '../../../lib/program'
import { fmtEn } from '../../../lib/dates'
import { opensOn } from '../../../lib/access'
import { SECTIONS, shelfUnits, unitState } from '../../../lib/sections'
import { Card, PageHead, Pill } from '../../../ui/kit'
import { FAMILIES } from './Builder'
import { usePullUp } from '../../../lib/pullUp'
import { OFFICIAL_NOTE, OFFICIAL_TESTS } from '../../../content/officialTests'
import { TRAP_SECTIONS } from '../../../content/trapCatalog'
import type { ItemAttempt } from '../../../lib/types'

/** The traps: one page for every section of the test; seen from the first day. */
function TrapsCard({ tests }: { tests: 'en' | 'gap' | 'both' }) {
  const n = TRAP_SECTIONS.filter((x) => tests === 'both' || x.exam === tests).reduce((m, x) => m + x.cards.length, 0)
  return (
    <Link to="/train/traps" className="mb-8 block">
      <Card tone="ink" className="flex items-center justify-between gap-4 transition-transform hover:-translate-y-0.5">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider opacity-60">🪤 {n} traps · all sections of the test</div>
          <div className="h-title mt-1 text-2xl">Traps</div>
          <div className="text-sm font-semibold opacity-80" lang="uk">Як у тесті будуються хибні варіанти — і як їх ловити. Пастку, в яку ти потрапиш, тобі покажуть одразу після помилки.</div>
        </div>
        <span className="btn btn-primary shrink-0">Open →</span>
      </Card>
    </Link>
  )
}

/* ───────────── Units: one card = one thing to practise ───────────── */

type Tone = 'card' | 'orange' | 'matcha' | 'ink'
interface UnitLink { to: string; label: string; external?: boolean }
interface Unit { key: string; week: number; eyebrow: string; title: string; ua: string; meta?: string; meta2?: string; links: UnitLink[]; tone?: Tone
  /** how many texts / tasks the card stands for (category counts) */
  weight?: number
  /** every question answered correctly (undefined = not tracked) */
  done?: boolean
  /** filter group inside a category (e.g. 'listening') */
  group?: string; groupLabel?: string }
type Cat = 'theory' | 'listening' | 'reading' | 'uoe' | 'gapv' | 'gapa' | 'strategy' | 'official'
/** old category links (before the sections of the real test) */
const ALIAS: Record<string, [Cat, string?]> = { wf: ['uoe', 'wf'], grammar: ['uoe', 'grammar'], en: ['listening'], gap: ['gapv'] }

export const CATS: Array<{ id: Cat; title: string; ua: string; tone: Tone }> = [
  { id: 'theory', title: 'Theory & secrets', ua: 'Секретики проходження тесту, схеми словотвору, правила. Повертайся будь-коли', tone: 'ink' },
  { id: 'listening', title: 'English · Listening', ua: 'Q1–12 · довгі й короткі записи', tone: 'card' },
  { id: 'reading', title: 'English · Reading', ua: 'Q13–27 · довгий текст і короткі тексти', tone: 'card' },
  { id: 'uoe', title: 'English · Use of English', ua: 'Q28–60 · граматика й лексика в текстах, пропуски в реченнях, словотвір (53–60 без штрафу)', tone: 'orange' },
  { id: 'gapv', title: 'GAP · Verbal', ua: 'Q1–26 · пропуски, аналогії, синонім + антонім, зайва частина, тексти', tone: 'card' },
  { id: 'gapa', title: 'GAP · Analytical', ua: 'Q27–54 · графіки, порівняння величин, достатність даних, математика, логіка', tone: 'card' },
  { id: 'strategy', title: 'Strategy & tests', ua: 'Стратегія штрафів і пробні тести, як на справжньому іспиті', tone: 'ink' },
  { id: 'official', title: 'Official SCIO tests', ua: `Обов’язково ознайомитися — кожен за своїм тижнем програми. ${OFFICIAL_NOTE}`, tone: 'matcha' },
]

function mockMeta(exam: 'en' | 'gap') {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith('scio.mock.') && k.endsWith('.' + exam))
  return keys.length ? 'In progress — continue' : undefined
}

/** The section of the real test a task section belongs to. */
function catOf(sec: { id: string; exam: 'en' | 'gap'; range: string }): Cat {
  if (sec.exam === 'gap') return Number(/–(\d+)/.exec(sec.range)?.[1] ?? 0) <= 26 ? 'gapv' : 'gapa'
  return sec.id === 'listening' ? 'listening' : sec.id === 'reading' ? 'reading' : 'uoe'
}

function useUnits() {
  const { profile } = useSession()
  const sid = profile!.id
  const attempts = useAttempts(sid) ?? []
  const acc = useAccess(sid, profile!.role === 'teacher')
  const last = latestByItem(withRetiredCredit(attempts)) // replaced content keeps the work already done
  const correctOf = (ids: string[]) => ids.filter((id) => last.get(id)?.correct).length
  const mastered = (ids: string[]) => `${correctOf(ids)}/${ids.length} mastered`
  /** a practice topic counts as done when the week's target (8, or all if fewer) is answered correctly */
  const topicDone = (ids: string[]) => correctOf(ids) >= Math.min(8, ids.length)

  const marks = useTheoryMarks(sid)
  const units: Record<Cat, Unit[]> = { theory: [], listening: [], reading: [], uoe: [], gapv: [], gapa: [], strategy: [], official: [] }

  for (const t of theoryTopics()) {
    const m = marks.get(t.id)
    const st = m?.status ? STATUS_UI[m.status] : null
    units.theory.push({
      key: `th-${t.id}`, week: t.week,
      eyebrow: `${t.kind === 'secret' ? '💡 Secret' : t.kind === 'wf' ? 'Use of English · Word formation' : 'Use of English · Grammar'} · week ${t.week}`,
      title: t.title, ua: t.ua,
      meta: st ? `${st.icon} ${st.en}` : m?.views ? 'Read · not marked yet' : 'Not read yet',
      links: [{ to: t.to, label: m?.views ? 'Read again' : 'Read' }],
      tone: t.kind === 'secret' ? 'ink' : 'card',
    })
  }

  for (const g of Object.keys(WF_GROUPS) as WfGroup[]) {
    const meta = WF_GROUPS[g]
    const ids = WF_ITEMS.filter((w) => w.group === g).map((w) => w.id)
    units.uoe.push({
      key: `wf-${g}`, week: meta.week, eyebrow: 'Use of English · Word formation · Q53–60', group: 'wf', groupLabel: 'Word formation · Q53–60', title: meta.en, ua: meta.ua, meta: mastered(ids), done: topicDone(ids),
      links: [
        { to: `/train/theory/${g}`, label: 'Theory' },
        { to: `/train/wf?group=${g}`, label: '8 gaps' },
      ],
    })
  }
  units.uoe.push({ key: 'wf-exam', week: 8, group: 'wf', groupLabel: 'Word formation · Q53–60', eyebrow: 'Use of English · Word formation · exam mode', title: '8 gaps in 5 minutes', ua: 'Повний набір 53–60 з таймером, слова з усіх тижнів', links: [{ to: '/train/wf-exam', label: 'Start' }], tone: 'ink' })

  for (const t of GRAMMAR) {
    units.uoe.push({ key: `g-${t.id}`, week: t.week, group: 'grammar', groupLabel: 'Grammar', eyebrow: 'Use of English · Grammar', title: t.title, ua: t.ua, meta: mastered(t.items.map((i) => i.id)), done: topicDone(t.items.map((i) => i.id)), links: [{ to: `/train/grammar/${t.id}`, label: 'Rule + practice' }] })
  }
  units.uoe.push({ key: 'g-top10', week: 8, group: 'grammar', groupLabel: 'Grammar', eyebrow: 'Use of English · Grammar · top-10', title: 'My top-10 growth points', ua: '10 граматичних завдань, де ти помилялася найчастіше', links: [{ to: '/train/top10', label: 'Start' }], tone: 'orange' })

  // English & GAP: one card per text / recording (or per week's set of single tasks), numbered “Listening 1 of 24”
  for (const sec of SECTIONS) {
    const shelfOf = new Map<string, boolean>()
    const list = sec.shelves.flatMap((sh) => shelfUnits(sh).map((u) => { shelfOf.set(u.key, sh.sets); return { u, sh } }))
      .sort((x, y) => x.u.week - y.u.week || Number(y.sh.sets) - Number(x.sh.sets))
    if (!list.length) continue
    const total = list.reduce((n, { u, sh }) => n + (sh.sets ? 1 : u.items.length), 0)
    let n = 1
    for (const { u, sh } of list) {
      const k = sh.sets ? 1 : u.items.length
      const range = k === 1 ? `${n}` : `${n}–${n + k - 1}`
      n += k
      const st = unitState(u, last)
      const nq = u.items.length
      const c = catOf(sec)
      const grp = c === 'listening' || c === 'reading' ? { group: `${sec.id}-${sh.key}`, groupLabel: sh.label } : { group: sec.id, groupLabel: `${sec.title} · ${sec.range}` }
      units[c].push({
        key: u.key, week: u.week, weight: k, done: st.state === 'done', ...grp,
        eyebrow: c === 'listening' || c === 'reading' ? `${sec.title} · ${sh.label} · ${sec.range}` : c === 'uoe' ? `Use of English · ${sec.title} · ${sec.range}` : `GAP · ${c === 'gapv' ? 'Verbal' : 'Analytical'} · ${sec.title}`,
        title: sh.sets ? u.title : sh.key === 'all' ? sec.title : sh.label,
        ua: '',
        meta: `${st.state === 'done' ? '✓ ' : ''}${st.correct}/${nq} correct`,
        meta2: `${range} of ${total}`,
        links: [{ to: u.to, label: st.state === 'new' ? 'Start' : st.state === 'doing' ? 'Continue' : 'Review' }],
      })
    }
  }

  units.strategy.push(
    { key: 's-bet', week: 1, eyebrow: 'Strategy · 10 tasks', title: 'Bet or pass', ua: 'Викресли — і вирішуй: ставити чи пропустити. Бал SCIO видно наживо.', links: [{ to: '/train/bet', label: 'Play' }], tone: 'ink' },
    { key: 's-mix', week: 2, eyebrow: 'Strategy · 10 tasks · personal', title: 'Daily mix', ua: '10 завдань з твоїх найслабших типів', links: [{ to: '/train/mix', label: 'Start' }], tone: 'orange' },
    { key: 's-clock', week: 2, eyebrow: 'Strategy · 12 minutes', title: 'Clock challenge', ua: '10 завдань за 12 хвилин — темп і правило 90 секунд', links: [{ to: '/train/clock', label: 'Start' }] },
    { key: 's-mock-en', week: 2, eyebrow: 'Mock test · 60 questions · 60 min', title: 'English mock test', ua: 'Новий повний тест з аудіюванням — жодного завдання з тренажерів. Створено школою ABROAD у форматі SCIO.', meta: mockMeta('en'), links: [{ to: '/train/mock/en', label: mockMeta('en') ? 'Continue' : 'Start' }], tone: 'orange' },
    { key: 's-mock-gap', week: 5, eyebrow: 'Mock test · 54 questions · 80 min', title: 'GAP mock test', ua: 'Новий повний тест — жодного завдання з тренажерів', meta: mockMeta('gap'), links: [{ to: '/train/mock/gap', label: mockMeta('gap') ? 'Continue' : 'Start' }], tone: 'orange' },
  )

  for (const t of [...OFFICIAL_TESTS].sort((a, b) => a.week - b.week)) {
    units.official.push({ key: t.id, week: Math.min(t.week, 9), eyebrow: 'Official test · обов’язково ознайомитися', title: t.title, ua: `${t.info ?? '60 хв · 60 завдань.'} Обов’язково ознайомитися: справжній формат і темп. У PDF правильні відповіді вже позначені SCIO, тож тест зараховується в план тижня, але не в середній бал пробних.`, links: [{ to: `/train/pdf/${t.id}`, label: 'PDF mode: timer + answer sheet' }, { to: t.url, label: 'Open PDF ↗', external: true }, ...(t.audio ? [{ to: t.audio, label: 'Audio ↗', external: true }] : [])] })
  }
  return { units, acc, attempts }
}

/** One rule for “this week”: what is in the week's plan (theory has its own block; games are extras). */
function inThisWeek(u: Unit, wnow: number) {
  return u.week === wnow && !u.key.startsWith('th-')
}

/* ───────────── Card (open or blurred-locked) ───────────── */

function UnitCard({ u, isNow, wnow, attention = false }: { u: Unit; isNow: boolean; wnow: number; attention?: boolean }) {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const open = acc.isOpen(u.week)
  const studentOpen = u.week <= acc.cur || acc.unlocked.has(u.week)
  const date = opensOn(u.week, acc.attempt2)
  const tone: Tone = u.done ? 'matcha' : isNow && open ? 'orange' : u.tone ?? 'card'
  // an open task from a past week that is still not done: its week instead of “this week”
  const overdue = open && u.done === false && u.week < wnow
  const body = (
    <Card tone={tone} className={`group flex h-full flex-col gap-3 ${attention ? 'attn' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider opacity-70">{u.eyebrow}</div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {isNow && open && <Pill>this week</Pill>}
          {overdue && <span className="rounded-full bg-orange px-2.5 py-0.5 text-[11px] font-black text-ink">week {u.week}</span>}
          {acc.teacher && !studentOpen && date && <Pill>у учня з {date.slice(8)}.{date.slice(5, 7)}</Pill>}
          {u.meta && <div className="text-xs font-bold">{u.meta}</div>}
        </div>
      </div>
      <div><div className="h-title text-xl">{u.title}</div>{u.ua && <div className="text-sm opacity-80" lang="uk">{u.ua}</div>}</div>
      <div className="mt-auto flex items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {u.links.map((l, k) => l.external
            ? <a key={l.to} href={l.to} target="_blank" rel="noreferrer" className={`btn !min-h-10 text-sm ${k === u.links.length - 1 ? 'btn-dark' : 'btn-ghost'}`}>{l.label}</a>
            : <Link key={l.to} to={l.to} className={`btn !min-h-10 text-sm ${k === u.links.length - 1 || u.links.length === 1 ? 'btn-dark' : 'btn-ghost'}`}>{l.label}</Link>)}
        </div>
        {u.meta2 && <div className="shrink-0 pb-1 text-right text-xs font-bold opacity-0 transition-opacity group-hover:opacity-70 group-focus-within:opacity-70">{u.meta2}</div>}
      </div>
    </Card>
  )
  if (open) return body
  return (
    <div className="relative" aria-disabled>
      <div className="pointer-events-none select-none opacity-60 blur-[3px]">{body}</div>
      <div className="absolute inset-0 grid place-items-center">
        <div className="rounded-2xl bg-bg/90 px-4 py-2 text-center shadow-lg">
          <div className="text-lg">🔒</div>
          <div className="text-sm font-bold">Opens {date ? fmtEn(date) : 'later'}</div>
          <div className="text-xs text-muted" lang="uk">відкриється за програмою</div>
        </div>
      </div>
    </div>
  )
}

/* ───────────── Hub: this week + categories ───────────── */

export default function Train() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const week = currentWeek(today, settings.attempt2)
  const wnow = week?.n ?? 1
  const { units, acc, attempts } = useUnits()
  const tests = readInfo(settings)?.tests ?? 'both'
  const gp = usePullUp(sid).total

  return (
    <div>
      <PageHead eyebrow="All materials" title={<>Library<span className="text-orange">.</span></>} ua="Тут усе за темами: теорія, секретики, усі завдання. Повертайся сюди, щоб повторити. План на сьогодні — у Today." />

      {gp > 0 && (
        <Link to="/pullup" className="mb-8 block">
          <Card tone="matcha" className="flex items-center justify-between gap-4">
            <div><div className="h-title text-2xl">Підтягнути · {gp}</div><div className="text-sm font-semibold" lang="uk">Слова, завдання з помилкою чи пропуском, теорія з ↻ або ?. Повтори — і вони зникнуть зі списку.</div></div>
            <span className="btn btn-dark shrink-0">Відкрити →</span>
          </Card>
        </Link>
      )}

      <TrapsCard tests={tests} />

      <h2 className="h-title mb-3 text-2xl">By topic</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATS.filter((c) => tests === 'both' || (tests === 'en' ? !['gapv', 'gapa'].includes(c.id) : !['listening', 'reading', 'uoe'].includes(c.id))).map((c) => {
          const list = units[c.id]
          const w = (u: Unit) => u.weight ?? 1
          const open = list.filter((u) => acc.isOpen(u.week)).reduce((x, u) => x + w(u), 0)
          const all = list.reduce((x, u) => x + w(u), 0)
          return (
            <Link key={c.id} to={`/train/c/${c.id}`}>
              <Card tone={c.tone} className="flex h-full min-h-40 flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5">
                <div><div className="h-title text-2xl">{c.title}</div><div className="mt-1 text-sm opacity-80" lang="uk">{c.ua}</div></div>
                <div className="flex items-center justify-between text-sm font-bold"><span>{open} of {all} open</span><span>→</span></div>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="mt-8">
        <Link to="/rules" className="btn btn-ghost">My 3 rules & penalty maths</Link>
      </div>
    </div>
  )
}

/** “Start here”: this week's theory as compact chips with her own marks. */

/** Course-wide counter: all secrets, how many she marked “Got it”. */
function CourseCounter() {
  const { profile } = useSession()
  const all = secretsTotal(useTheoryMarks(profile!.id))
  return (
    <Link to="/train/c/theory" className="shrink-0 md:text-right" title="All secrets of the course">
      <div className="h-display text-4xl tabular-nums">{all.got}<span className="opacity-50">/{all.total}</span></div>
      <div className="text-[11px] font-bold uppercase opacity-70">secrets in the course</div>
      <div className="text-[11px] font-semibold opacity-60" lang="uk">усі, що треба запам’ятати</div>
    </Link>
  )
}

/** Footnote: what the chip marks mean. */
function MarkLegend() {
  return (
    <div className="flex flex-wrap justify-end gap-x-3 gap-y-1 text-[11px] font-semibold opacity-60" lang="uk">
      <span>✓ зрозуміла</span><span>↻ треба повторити</span><span>? не розумію</span><span>👁 прочитала, без позначки</span><span>💡 📘 ще не читала</span>
    </div>
  )
}

/** The light block = theory & secrets of one week (the same look everywhere). */
function TheoryWeek({ week, variant }: { week: number; variant: 'start' | 'now' | 'past' | 'future' }) {
  const { profile } = useSession()
  const marks = useTheoryMarks(profile!.id)
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const list = theoryTopics().filter((t) => t.week === week)
  if (!list.length || (variant === 'start' && !acc.isOpen(week))) return null
  const locked = !acc.isOpen(week)
  const date = opensOn(week, acc.attempt2)
  const got = list.filter((t) => marks.get(t.id)?.status === 'got').length
  const chips = (
    <div className="flex flex-wrap gap-2">
      {list.map((t) => {
        const m = marks.get(t.id)
        const st = m?.status ? STATUS_UI[m.status] : null
        return (
          <Link key={t.id} to={t.to} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${st ? st.cls : m?.views ? 'bg-bg/15' : 'border border-bg/40'}`}>
            <span className="text-center">{st ? st.icon : m?.views ? '👁' : t.kind === 'secret' ? '💡' : '📘'}</span>{t.title}
          </Link>
        )
      })}
    </div>
  )
  return (
    <Card tone="ink" className={`relative flex flex-col gap-4 ${variant === 'now' ? 'ring-4 ring-orange' : ''}`}>
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider opacity-60">{variant === 'start' ? `Start here · week ${week}` : `Week ${week}`}{date ? ` · ${fmtEn(date)}` : ''}{variant === 'now' ? ' · this week' : ''}</div>
          <div className="h-title mt-1 text-2xl">{variant === 'start' ? 'Secrets & theory of the week' : `Secrets & theory · week ${week}`}</div>
          {variant === 'start' && <div className="mt-0.5 text-sm opacity-80" lang="uk">Спершу прочитай, як проходити завдання, потім тренуйся. Після читання залиш позначку.</div>}
        </div>
        {variant === 'start' && <CourseCounter />}
      </div>
      {!locked && (
        <div className="flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg/15"><div className="h-full rounded-full bg-orange" style={{ width: `${(got / list.length) * 100}%` }} /></div>
          <span className="shrink-0 text-xs font-bold opacity-70">{variant === 'start' ? 'this week ' : ''}{got}/{list.length} got it</span>
        </div>
      )}
      {locked ? (
        <div className="relative">
          <div className="pointer-events-none select-none opacity-60 blur-[3px]" aria-hidden>{chips}</div>
          <div className="absolute inset-0 grid place-items-center"><div className="rounded-2xl bg-fg px-4 py-2 text-center text-bg shadow-lg"><div className="text-sm font-bold">🔒 Opens {date ? fmtEn(date) : 'later'}</div><div className="text-xs opacity-70" lang="uk">відкриється за програмою</div></div></div>
        </div>
      ) : chips}
      {variant === 'start' && <MarkLegend />}
    </Card>
  )
}

/** Theory & secrets: the same light blocks, one per week. */
function TheoryCategory() {
  const { profile } = useSession()
  const today = useToday()
  const settings = useSettings(profile!.id)
  const wnow = currentWeek(today, settings.attempt2)?.n ?? 1
  const weeks = [...new Set(theoryTopics().map((t) => t.week))].sort((a, b) => a - b)
  const meta = CATS.find((c) => c.id === 'theory')!
  return (
    <div>
      <BackLink fallback="/train" label="Library" />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <PageHead title={<>{meta.title}<span className="text-orange">.</span></>} ua={meta.ua} />
        <div className="mb-8"><CourseCounter /></div>
      </div>
      <TrapsCard tests={profile!.role === 'teacher' ? 'both' : readInfo(settings)?.tests ?? 'both'} />
      <div className="mb-4"><MarkLegend /></div>
      <div className="flex flex-col gap-4">
        {weeks.map((w) => <TheoryWeek key={w} week={w} variant={w === wnow ? 'now' : w < wnow ? 'past' : 'future'} />)}
      </div>
    </div>
  )
}

/** One category: all its units across the weeks (open first, locked blurred with a date). */
export function TrainCategory() {
  const { cat: raw = 'uoe' } = useParams() as { cat: string }
  const [params, setParams] = useSearchParams()
  const [cat, aliasF] = ALIAS[raw] ?? [raw as Cat]
  const { profile } = useSession()
  const today = useToday()
  const settings = useSettings(profile!.id)
  const wnow = currentWeek(today, settings.attempt2)?.n ?? 1
  const { units, acc } = useUnits()
  const meta = CATS.find((c) => c.id === cat) ?? CATS[0]
  if (cat === 'theory') return <TheoryCategory />
  const all = [...units[cat]].sort((a, b) => Number(!acc.isOpen(a.week)) - Number(!acc.isOpen(b.week)) || a.week - b.week)
  const groups = [...new Map(all.filter((u) => u.group).map((u) => [u.group!, u.groupLabel ?? u.group!])).entries()]
    // in the order of the real test (Q numbers); groups without a number (Grammar) first
    .sort((x, y) => Number(/Q(\d+)/.exec(x[1])?.[1] ?? 0) - Number(/Q(\d+)/.exec(y[1])?.[1] ?? 0))
  const f = params.get('f') ?? aliasF ?? null
  const list = f ? all.filter((u) => u.group === f) : all
  // pulse the two oldest open tasks from past weeks that are still not done
  const attention = new Set(all.filter((u) => acc.isOpen(u.week) && u.done === false && u.week < wnow).sort((a, b) => a.week - b.week).slice(0, 2).map((u) => u.key))
  return (
    <div>
      <BackLink fallback="/train" label="Library" />
      <PageHead title={<>{meta.title}<span className="text-orange">.</span></>} ua={meta.ua} />
      {groups.length > 1 && (
        <div className="-mt-2 mb-5 flex flex-wrap gap-2">
          {[['', 'All'] as [string, string], ...groups].map(([id, label]) => (
            <button key={id || 'all'} onClick={() => setParams(id ? { f: id } : {}, { replace: true })}
              className={`rounded-full px-4 py-1.5 text-sm font-bold ${(f ?? '') === id ? 'bg-fg text-bg' : 'border border-line'}`}>{label}</button>
          ))}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((u) => <UnitCard key={u.key} u={u} isNow={inThisWeek(u, wnow)} wnow={wnow} attention={attention.has(u.key)} />)}
      </div>
    </div>
  )
}

export type { ItemAttempt }
