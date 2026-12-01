import { Link } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAccess, useAttempts, useSettings, useToday } from '../../../lib/hooks'
import { OpensPill } from '../../../ui/Gate'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { GRAMMAR } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType } from '../../../lib/items'
import { latestByItem, growthPoints } from '../../../lib/practice'
import { currentWeek, getWeeks } from '../../../lib/program'
import { fmtEn } from '../../../lib/dates'
import { TASK_TYPES } from '../../../lib/taskTypes'
import { Card, PageHead, Pill, Tile, Ua } from '../../../ui/kit'
import { FAMILIES } from './Builder'
import { OFFICIAL_TESTS } from '../../../content/officialTests'


function mockMeta(exam: 'en' | 'gap') {
  const keys = Object.keys(localStorage).filter((k) => k.startsWith('scio.mock.') && k.endsWith('.' + exam))
  return keys.length ? 'In progress — continue →' : 'Start →'
}

export default function Train() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const attempts = useAttempts(sid) ?? []
  const acc = useAccess(sid, profile!.role === 'teacher')
  const week = currentWeek(today, settings.attempt2)
  const weeks = getWeeks(settings.attempt2)
  const last = latestByItem(attempts)
  const wnow = week?.n ?? 1
  const opens = (n: number) => weeks.find((w) => w.n === n)?.start
  const gpWf = growthPoints(WF_ITEMS.filter((i) => acc.isOpen(i.week)), attempts).length
  const gpMcq = growthPoints(MCQ_ITEMS.filter((i) => acc.isOpen(i.week)), attempts).length

  const progress = (ids: string[]) => {
    const seen = ids.filter((id) => last.has(id))
    return { seen: seen.length, right: seen.filter((id) => last.get(id)!.correct).length, total: ids.length }
  }

  return (
    <div>
      <PageHead eyebrow={week ? `Week ${week.n}` : 'Program starts 1 Dec'} title={<>Train<span className="text-orange">.</span></>} ua="Тренажери за темами програми. Помилки автоматично стають «точками росту» для повторення." />

      {(gpWf + gpMcq) > 0 && (
        <Link to="/train/review" className="mb-6 block">
          <Card tone="matcha" className="flex items-center justify-between gap-4">
            <div><div className="h-title text-2xl">Growth points · {gpWf + gpMcq}</div><div className="text-sm font-semibold" lang="uk">Завдання, де була помилка чи пропуск. Повтори — і вони зникнуть зі списку.</div></div>
            <span className="btn btn-dark shrink-0">Review →</span>
          </Card>
        </Link>
      )}

      <Section title="Strategy & tests" ua="Стратегія штрафів і пробні тести, як на справжньому іспиті">
        <Tile to="/train/bet" tone="ink" title="Bet or pass" ua="Викресли — і вирішуй: ставити чи пропустити. Бал Scio видно наживо." meta="10 tasks" />
        <Tile to="/train/mix" tone="matcha" title="Daily mix" ua="10 завдань з твоїх найслабших типів" meta="10 tasks · personal" />
        <Tile to="/train/clock" title="Clock challenge" ua="10 завдань за 12 хвилин — тренуємо темп і правило 90 секунд" meta="12 minutes" />
        <Tile to="/train/mock/en" tone="orange" title="English mock test" ua="60 завдань · 60 хв · таймер, навігація, позначки" meta={mockMeta('en')} />
        <Tile to={acc.isOpen(5) ? '/train/mock/gap' : undefined} onClick={acc.isOpen(5) ? undefined : () => {}} tone={acc.isOpen(5) ? 'orange' : 'card'} title="GAP mock test" ua="54 завдання · 80 хв · новий тест, якого немає в тренажерах" meta={acc.isOpen(5) ? mockMeta('gap') : <OpensPill week={5} />} />
      </Section>

      <Section title="Word formation" ua="Словотвір · Q53–60 · без штрафу">
        {(Object.keys(WF_GROUPS) as WfGroup[]).map((g) => {
          const meta = WF_GROUPS[g]
          const pr = progress(WF_ITEMS.filter((w) => w.group === g).map((w) => w.id))
          const isNow = meta.week === wnow
          return (
            <Card key={g} tone={isNow ? 'orange' : 'card'} className={`flex flex-col gap-3 ${acc.isOpen(meta.week) ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-2">
                <div><div className="text-xs font-bold uppercase tracking-wider opacity-70">Week {meta.week}</div><div className="h-title text-xl">{meta.en}</div><div className="text-sm opacity-80" lang="uk">{meta.ua}</div></div>
                {isNow ? <Pill>this week</Pill> : <OpensPill week={meta.week} />}
              </div>
              <div className="text-sm font-semibold">{pr.right}/{pr.total} mastered · {pr.seen} tried</div>
              {acc.isOpen(meta.week) && <div className="flex flex-wrap gap-2">
                <Link to={`/train/wf?group=${g}`} className={`btn ${isNow ? 'btn-dark' : 'btn-primary'}`}>8 gaps</Link>
                {FAMILIES[g] && <Link to={`/train/builder?group=${g}`} className="btn btn-ghost">Builder</Link>}
              </div>}
            </Card>
          )
        })}
        <Card tone="ink" className={`flex flex-col justify-between gap-3 ${acc.isOpen(8) ? '' : 'opacity-60'}`}>
          <div><div className="flex items-start justify-between gap-2"><div className="text-xs font-bold uppercase tracking-wider opacity-70">Week 8 · exam mode</div><OpensPill week={8} /></div><div className="h-title text-xl">8 gaps in 5 minutes</div><div className="text-sm opacity-80" lang="uk">Повний набір 53–60 з таймером, слова з усіх тижнів</div></div>
          {acc.isOpen(8) && <Link to="/train/wf-exam" className="btn btn-primary self-start">Start</Link>}
        </Card>
        <Card className="flex flex-col justify-between gap-3">
          <div><div className="text-xs font-bold uppercase tracking-wider text-muted">Game</div><div className="h-title text-xl">Suffix sorter</div><div className="text-sm text-muted" lang="uk">Іменник, прикметник, дієслово чи прислівник? Визнач за суфіксом.</div></div>
          <Link to="/train/sorter" className="btn btn-ghost self-start">Play</Link>
        </Card>
      </Section>

      <Section title="Grammar" ua="Коротке правило + вправи у форматі Scio">
        {GRAMMAR.map((g) => {
          const pr = progress(g.items.map((i) => i.id))
          const isNow = g.week === wnow
          return (
            <Link key={g.id} to={acc.isOpen(g.week) ? `/train/grammar/${g.id}` : '#'} onClick={(e) => { if (!acc.isOpen(g.week)) e.preventDefault() }}>
              <Card tone={isNow ? 'orange' : 'card'} className={`flex h-full flex-col gap-3 transition-transform ${acc.isOpen(g.week) ? 'hover:-translate-y-0.5' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-2"><div className="text-xs font-bold uppercase tracking-wider opacity-70">Week {g.week}</div>{isNow ? <Pill>this week</Pill> : <OpensPill week={g.week} />}</div>
                <div><div className="h-title text-xl">{g.title}</div><div className="text-sm opacity-80" lang="uk">{g.ua}</div></div>
                <div className="mt-auto text-sm font-semibold">{pr.right}/{pr.total} mastered</div>
              </Card>
            </Link>
          )
        })}
        <Link to={acc.isOpen(8) ? '/train/top10' : '#'} onClick={(e) => { if (!acc.isOpen(8)) e.preventDefault() }}>
          <Card tone="matcha" className={`flex h-full flex-col gap-3 ${acc.isOpen(8) ? '' : 'opacity-60'}`}>
            <div className="flex items-start justify-between gap-2"><div className="text-xs font-bold uppercase tracking-wider opacity-70">Week 8</div><OpensPill week={8} /></div>
            <div><div className="h-title text-xl">My top-10 growth points</div><div className="text-sm opacity-80" lang="uk">10 граматичних завдань, де ти помилялася найчастіше</div></div>
          </Card>
        </Link>
      </Section>

      {(['en', 'gap'] as const).map((exam) => (
        <Section key={exam} title={exam === 'en' ? 'English · task types' : 'GAP · task types'} ua={exam === 'en' ? 'Англійська за типами завдань' : 'GAP за типами · з викреслюванням варіантів'}>
          {TASK_TYPES.filter((t) => t.exam === exam && t.id !== 'en_word_formation').map((t) => {
            const items = mcqByType(t.id)
            if (!items.length) return null
            const firstWeek = Math.min(...items.map((i) => i.week))
            const open = items.filter((i) => acc.isOpen(i.week))
            const pr = progress(open.map((i) => i.id))
            const isNow = items.some((i) => i.week === wnow)
            const texts = new Set(open.map((i) => i.set).filter(Boolean)).size
            return (
              <Card key={t.id} tone={isNow ? 'orange' : 'card'} className={`flex flex-col gap-3 ${open.length ? '' : 'opacity-60'}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-70">{exam === 'gap' ? 'GAP' : 'English'} · Q{t.range[0]}–{t.range[1]}</div>
                  {open.length ? (isNow ? <Pill>this week</Pill> : null) : <OpensPill week={firstWeek} />}
                </div>
                <div><div className="h-title text-xl">{t.en}</div><div className="text-sm opacity-80" lang="uk">{t.ua}</div></div>
                <div className="text-sm font-semibold">{open.length ? <>{pr.right}/{pr.total} mastered{texts ? ` · ${texts} ${t.id === 'en_listening' ? 'long recording' : 'text'}${texts > 1 ? 's' : ''}` : ''}</> : 'Opens with the program'}{acc.teacher && open.length < items.length ? ` · всього ${items.length}` : ''}</div>
                {open.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {texts > 0 && <Link to={`/train/drill/${t.id}`} className="btn btn-dark">{t.id === 'en_listening' ? 'Long recording' : 'Next text'}</Link>}
                    {open.some((i) => !i.set) && <Link to={`/train/drill/${t.id}?mode=short`} className={`btn ${texts ? 'btn-ghost' : 'btn-dark'}`}>{t.id === 'en_listening' ? 'Short recordings' : 'Practise 8'}</Link>}
                  </div>
                )}
              </Card>
            )
          })}
        </Section>
      ))}

      <Section title="Official Scio tests" ua="Справжні тести з відкритого архіву Scio (PDF). Результат вносимо разом з Анастасією.">
        {[...OFFICIAL_TESTS].sort((a, b) => a.week - b.week).map((t) => {
          const open = acc.isOpen(Math.min(t.week, 9))
          return (
            <Card key={t.id} className={`flex flex-col gap-3 ${open ? '' : 'opacity-60'}`}>
              <div className="flex items-start justify-between gap-2"><div className="text-xs font-bold uppercase tracking-wider text-muted">{t.note}</div>{!open && <OpensPill week={Math.min(t.week, 9)} />}</div>
              <div className="h-title text-xl">{t.title}</div>
              <div className="text-xs text-muted" lang="uk">{t.info ?? '60 хв · 60 завдань. Аудіо в архіві немає — частину Listening тренуй у застосунку.'}</div>
              {open && <a href={t.url} target="_blank" rel="noreferrer" className="btn btn-ghost self-start">Open PDF ↗</a>}
            </Card>
          )
        })}
      </Section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link to="/rules" className="btn btn-ghost">My 3 rules & penalty maths</Link>
      </div>
    </div>
  )
}

function Section({ title, ua, children }: { title: string; ua: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex flex-col gap-0.5 border-b border-line pb-2 md:flex-row md:items-baseline md:gap-3"><h2 className="h-title text-2xl">{title}</h2><span className="text-sm text-muted" lang="uk">{ua}</span></div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  )
}
