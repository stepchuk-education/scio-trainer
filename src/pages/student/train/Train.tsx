import { Link, useParams } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { useSession } from '../../../app/session'
import { useAccess, useAttempts, useSettings, useTheoryMarks, useToday } from '../../../lib/hooks'
import { theoryTopics, secretsTotal, STATUS_UI } from '../../../lib/theory'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { GRAMMAR } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType } from '../../../lib/items'
import { latestByItem, growthPoints } from '../../../lib/practice'
import { currentWeek } from '../../../lib/program'
import { fmtEn } from '../../../lib/dates'
import { opensOn } from '../../../lib/access'
import { TASK_TYPES } from '../../../lib/taskTypes'
import { Card, PageHead, Pill } from '../../../ui/kit'
import { FAMILIES } from './Builder'
import { OFFICIAL_TESTS } from '../../../content/officialTests'
import type { ItemAttempt } from '../../../lib/types'

/* ───────────── Units: one card = one thing to practise ───────────── */

type Tone = 'card' | 'orange' | 'matcha' | 'ink'
interface UnitLink { to: string; label: string; external?: boolean }
interface Unit { key: string; week: number; eyebrow: string; title: string; ua: string; meta?: string; meta2?: string; links: UnitLink[]; tone?: Tone }
type Cat = 'theory' | 'strategy' | 'wf' | 'grammar' | 'en' | 'gap' | 'official'

export const CATS: Array<{ id: Cat; title: string; ua: string; tone: Tone }> = [
  { id: 'theory', title: 'Theory & secrets', ua: 'Секретики проходження тесту, схеми словотвору, правила. Повертайся будь-коли', tone: 'ink' },
  { id: 'wf', title: 'Word formation', ua: 'Словотвір · Q53–60 · без штрафу — 8 «безкоштовних» балів', tone: 'orange' },
  { id: 'grammar', title: 'Grammar', ua: 'Правило-схема + вправи у форматі Scio', tone: 'card' },
  { id: 'en', title: 'English · task types', ua: 'Аудіювання, читання, тексти з пропусками', tone: 'card' },
  { id: 'gap', title: 'GAP · task types', ua: 'Усі 12 типів завдань з викреслюванням', tone: 'card' },
  { id: 'strategy', title: 'Strategy & tests', ua: 'Стратегія штрафів і пробні тести, як на справжньому іспиті', tone: 'ink' },
  { id: 'official', title: 'Official Scio tests', ua: 'Справжні тести з архіву Scio (PDF)', tone: 'matcha' },
]

function mockMeta(exam: 'en' | 'gap') {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith('scio.mock.') && k.endsWith('.' + exam))
  return keys.length ? 'In progress — continue' : undefined
}

function useUnits() {
  const { profile } = useSession()
  const sid = profile!.id
  const attempts = useAttempts(sid) ?? []
  const acc = useAccess(sid, profile!.role === 'teacher')
  const wnow = currentWeek(useToday(), useSettings(sid).attempt2)?.n ?? 1
  const last = latestByItem(attempts)
  const mastered = (ids: string[]) => {
    const seen = ids.filter((id) => last.has(id))
    return `${seen.filter((id) => last.get(id)!.correct).length}/${ids.length} mastered`
  }

  const marks = useTheoryMarks(sid)
  const units: Record<Cat, Unit[]> = { theory: [], wf: [], grammar: [], en: [], gap: [], strategy: [], official: [] }

  for (const t of theoryTopics()) {
    const m = marks.get(t.id)
    const st = m?.status ? STATUS_UI[m.status] : null
    units.theory.push({
      key: `th-${t.id}`, week: t.week,
      eyebrow: `${t.kind === 'secret' ? '💡 Secret' : t.kind === 'wf' ? 'Word formation' : 'Grammar'} · week ${t.week}`,
      title: t.title, ua: t.ua,
      meta: st ? `${st.icon} ${st.en}` : m?.views ? 'Read · not marked yet' : 'Not read yet',
      links: [{ to: t.to, label: m?.views ? 'Read again' : 'Read' }],
      tone: t.kind === 'secret' ? 'ink' : 'card',
    })
  }

  for (const g of Object.keys(WF_GROUPS) as WfGroup[]) {
    const meta = WF_GROUPS[g]
    const ids = WF_ITEMS.filter((w) => w.group === g).map((w) => w.id)
    units.wf.push({
      key: `wf-${g}`, week: meta.week, eyebrow: `Week ${meta.week}`, title: meta.en, ua: meta.ua, meta: mastered(ids),
      links: [
        { to: `/train/theory/${g}`, label: 'Theory' },
        { to: `/train/wf?group=${g}`, label: '8 gaps' },
        ...(FAMILIES[g] ? [{ to: `/train/builder?group=${g}`, label: 'Builder' }] : []),
      ],
    })
  }
  units.wf.push({ key: 'wf-sorter', week: 1, eyebrow: 'Game', title: 'Suffix sorter', ua: 'Іменник, прикметник, дієслово чи прислівник? Визнач за суфіксом.', links: [{ to: '/train/sorter', label: 'Play' }] })
  units.wf.push({ key: 'wf-exam', week: 8, eyebrow: 'Week 8 · exam mode', title: '8 gaps in 5 minutes', ua: 'Повний набір 53–60 з таймером, слова з усіх тижнів', links: [{ to: '/train/wf-exam', label: 'Start' }], tone: 'ink' })

  for (const t of GRAMMAR) {
    units.grammar.push({ key: `g-${t.id}`, week: t.week, eyebrow: `Week ${t.week}`, title: t.title, ua: t.ua, meta: mastered(t.items.map((i) => i.id)), links: [{ to: `/train/grammar/${t.id}`, label: 'Rule + practice' }] })
  }
  units.grammar.push({ key: 'g-top10', week: 8, eyebrow: 'Week 8', title: 'My top-10 growth points', ua: '10 граматичних завдань, де ти помилялася найчастіше', links: [{ to: '/train/top10', label: 'Start' }], tone: 'orange' })

  for (const exam of ['en', 'gap'] as const) {
    for (const t of TASK_TYPES.filter((x) => x.exam === exam && x.id !== 'en_word_formation')) {
      const items = mcqByType(t.id)
      if (!items.length) continue
      const open = items.filter((i) => acc.isOpen(i.week))
      const texts = new Set(items.map((i) => i.set).filter(Boolean)).size
      // one unit = a text / recording (a set) or a single task
      const unitWeek = new Map<string, number>()
      for (const i of items) unitWeek.set(i.set ?? i.id, i.week)
      const all = unitWeek.size
      const openN = [...unitWeek.values()].filter((w) => acc.isOpen(w)).length
      const fresh = [...unitWeek.values()].filter((w) => w === wnow && acc.isOpen(w)).length
      const noun = t.id === 'en_listening' ? 'recordings' : texts || t.id.endsWith('short_texts') ? 'texts' : 'tasks'
      const links: UnitLink[] = []
      if (texts) links.push({ to: `/train/drill/${t.id}`, label: t.id === 'en_listening' ? 'Long recording' : 'Next text' })
      if (items.some((i) => !i.set)) links.push({ to: `/train/drill/${t.id}?mode=short`, label: t.id === 'en_listening' ? 'Short recordings' : 'Practise 8' })
      units[exam].push({
        key: t.id, week: Math.min(...items.map((i) => i.week)), eyebrow: `${exam === 'gap' ? 'GAP' : 'English'} · Q${t.range[0]}–${t.range[1]}`,
        title: t.en, ua: t.ua, meta: mastered((open.length ? open : items).map((i) => i.id)), links,
        meta2: `${fresh ? `${fresh} new this week · ` : ''}${openN} of ${all} ${noun} open`,
      })
    }
  }

  units.strategy.push(
    { key: 's-bet', week: 1, eyebrow: '10 tasks', title: 'Bet or pass', ua: 'Викресли — і вирішуй: ставити чи пропустити. Бал Scio видно наживо.', links: [{ to: '/train/bet', label: 'Play' }], tone: 'ink' },
    { key: 's-mix', week: 2, eyebrow: '10 tasks · personal', title: 'Daily mix', ua: '10 завдань з твоїх найслабших типів', links: [{ to: '/train/mix', label: 'Start' }], tone: 'orange' },
    { key: 's-clock', week: 2, eyebrow: '12 minutes', title: 'Clock challenge', ua: '10 завдань за 12 хвилин — темп і правило 90 секунд', links: [{ to: '/train/clock', label: 'Start' }] },
    { key: 's-mock-en', week: 10, eyebrow: '60 questions · 60 min · phase 2', title: 'English mock test', ua: 'Для спроби 2: таймер, навігація, позначки — як на іспиті. До 30.01 англійські пробні — офіційні тести Scio', meta: mockMeta('en'), links: [{ to: '/train/mock/en', label: mockMeta('en') ? 'Continue' : 'Start' }], tone: 'orange' },
    { key: 's-mock-gap', week: 5, eyebrow: '54 questions · 80 min', title: 'GAP mock test', ua: 'Новий повний тест — жодного завдання з тренажерів', meta: mockMeta('gap'), links: [{ to: '/train/mock/gap', label: mockMeta('gap') ? 'Continue' : 'Start' }], tone: 'orange' },
  )

  for (const t of [...OFFICIAL_TESTS].sort((a, b) => a.week - b.week)) {
    units.official.push({ key: t.id, week: Math.min(t.week, 9), eyebrow: t.note ?? '', title: t.title, ua: t.info ?? '60 хв · 60 завдань. Аудіо в архіві немає — частину Listening тренуй у застосунку.', links: [{ to: t.url, label: 'Open PDF ↗', external: true }] })
  }
  return { units, acc, attempts }
}

/** One rule for “this week”: what is in the week's plan (theory has its own block; games are extras). */
function inThisWeek(u: Unit, wnow: number) {
  return u.week === wnow && !u.key.startsWith('th-') && u.key !== 'wf-sorter'
}

/* ───────────── Card (open or blurred-locked) ───────────── */

function UnitCard({ u, isNow }: { u: Unit; isNow: boolean }) {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const open = acc.isOpen(u.week)
  const studentOpen = u.week <= acc.cur || acc.unlocked.has(u.week)
  const date = opensOn(u.week, acc.attempt2)
  const tone: Tone = isNow && open ? 'orange' : u.tone ?? 'card'
  const body = (
    <Card tone={tone} className="flex h-full flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider opacity-70">{u.eyebrow}</div>
        {isNow && open && <Pill>this week</Pill>}
        {acc.teacher && !studentOpen && date && <Pill>у учня з {date.slice(8)}.{date.slice(5, 7)}</Pill>}
      </div>
      <div><div className="h-title text-xl">{u.title}</div><div className="text-sm opacity-80" lang="uk">{u.ua}</div></div>
      {(u.meta || u.meta2) && <div>{u.meta && <div className="text-sm font-semibold">{u.meta}</div>}{u.meta2 && <div className="text-xs font-bold opacity-70">{u.meta2}</div>}</div>}
      <div className="mt-auto flex flex-wrap gap-2">
        {u.links.map((l, k) => l.external
          ? <a key={l.to} href={l.to} target="_blank" rel="noreferrer" className={`btn !min-h-10 text-sm ${k === u.links.length - 1 ? 'btn-dark' : 'btn-ghost'}`}>{l.label}</a>
          : <Link key={l.to} to={l.to} className={`btn !min-h-10 text-sm ${k === u.links.length - 1 || u.links.length === 1 ? 'btn-dark' : 'btn-ghost'}`}>{l.label}</Link>)}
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
  const gp = growthPoints(WF_ITEMS.filter((i) => acc.isOpen(i.week)), attempts).length + growthPoints(MCQ_ITEMS.filter((i) => acc.isOpen(i.week)), attempts).length
  const thisWeek = (Object.values(units).flat() as Unit[]).filter((u) => inThisWeek(u, wnow))

  return (
    <div>
      <PageHead eyebrow={week ? `Week ${week.n}` : 'Program starts 1 Dec'} title={<>Train<span className="text-orange">.</span></>} ua="Почни зі «Start here»: як проходити завдання. Потім «This week». Помилки автоматично стають «точками росту»." />

      <WeekSecrets week={wnow} />

      {thisWeek.length > 0 && (
        <section className="mb-8">
          <h2 className="h-title mb-3 text-2xl">This week</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{thisWeek.map((u) => <UnitCard key={u.key} u={u} isNow />)}</div>
        </section>
      )}

      {gp > 0 && (
        <Link to="/train/review" className="mb-8 block">
          <Card tone="orange" className="flex items-center justify-between gap-4">
            <div><div className="h-title text-2xl">Growth points · {gp}</div><div className="text-sm font-semibold" lang="uk">Завдання, де була помилка чи пропуск. Повтори — і вони зникнуть зі списку.</div></div>
            <span className="btn btn-dark shrink-0">Review →</span>
          </Card>
        </Link>
      )}

      <h2 className="h-title mb-3 text-2xl">All trainers</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {CATS.map((c) => {
          const list = units[c.id]
          const open = list.filter((u) => acc.isOpen(u.week)).length
          return (
            <Link key={c.id} to={`/train/c/${c.id}`}>
              <Card tone={c.tone} className="flex h-full min-h-40 flex-col justify-between gap-4 transition-transform hover:-translate-y-0.5">
                <div><div className="h-title text-2xl">{c.title}</div><div className="mt-1 text-sm opacity-80" lang="uk">{c.ua}</div></div>
                <div className="flex items-center justify-between text-sm font-bold"><span>{open} of {list.length} open</span><span>→</span></div>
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
function WeekSecrets({ week }: { week: number }) {
  return <section className="mb-8"><TheoryWeek week={week} variant="start" /></section>
}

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
      <BackLink fallback="/train" />
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <PageHead title={<>{meta.title}<span className="text-orange">.</span></>} ua={meta.ua} />
        <div className="mb-8"><CourseCounter /></div>
      </div>
      <div className="mb-4"><MarkLegend /></div>
      <div className="flex flex-col gap-4">
        {weeks.map((w) => <TheoryWeek key={w} week={w} variant={w === wnow ? 'now' : w < wnow ? 'past' : 'future'} />)}
      </div>
    </div>
  )
}

/** One category: all its units across the weeks (open first, locked blurred with a date). */
export function TrainCategory() {
  const { cat = 'wf' } = useParams() as { cat: Cat }
  const { profile } = useSession()
  const today = useToday()
  const settings = useSettings(profile!.id)
  const wnow = currentWeek(today, settings.attempt2)?.n ?? 1
  const { units, acc } = useUnits()
  const meta = CATS.find((c) => c.id === cat) ?? CATS[0]
  if (cat === 'theory') return <TheoryCategory />
  const list = [...units[cat]].sort((a, b) => Number(!acc.isOpen(a.week)) - Number(!acc.isOpen(b.week)) || a.week - b.week)
  return (
    <div>
      <BackLink fallback="/train" />
      <PageHead title={<>{meta.title}<span className="text-orange">.</span></>} ua={meta.ua} />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((u) => <UnitCard key={u.key} u={u} isNow={inThisWeek(u, wnow)} />)}
      </div>
    </div>
  )
}

export type { ItemAttempt }
