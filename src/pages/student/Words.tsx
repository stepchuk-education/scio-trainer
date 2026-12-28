import { useState } from 'react'
import { useSingleOpen } from '../../ui/singleOpen'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useAccess, useAllWords, useCustomWords, useLogs, usePacks, useProgressMap, useSettings, useToday } from '../../lib/hooks'
import { packProgress } from '../../lib/wordPlan'
import { dailyPortion, perDayOf, wordsGoal, PACES } from '../../lib/dailyWords'
import { readInfo, withInfo } from '../../lib/info'
import { currentWeek, getWeeks } from '../../lib/program'
import { fmtEn } from '../../lib/dates'
import { wordStats } from '../../lib/stats'
import { resetWord, saveSettings, updateCustomWord } from '../../lib/repo'
import { Bar, Card, PageHead, Pill, Ua } from '../../ui/kit'
import { useCardMode } from './useCardMode'
import Donut from '../../ui/Donut'
import { WordScheme, isPair } from '../../ui/WordScheme'
import { WordTags } from '../../ui/WordTags'
import { MATH_WORDS, MATH_FROM_WEEK, MATH_PER_DAY } from '../../lib/mathWords'
import { dictWord } from '../../lib/dictionary'
import { StudentWordsLinks } from '../teacher/StudentWordsLinks'
import type { Word, WordProgress } from '../../lib/types'

export default function Words() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const words = useAllWords(sid)
  const PACKS = usePacks(sid)
  const custom = useCustomWords(sid)
  const map = useProgressMap(sid)
  const [mode, setMode] = useCardMode()
  const [open, setOpen, box] = useSingleOpen<number | 'mine' | 'maths' | null>(null)
  const week = currentWeek(today, settings.attempt2)
  const weeks = getWeeks(settings.attempt2)
  const mine = words.filter((w) => w.pack === 'mine')
  const access = useAccess(sid, profile!.role === 'teacher')
  const logs = useLogs(sid)
  const perDay = perDayOf(settings)
  const portion = dailyPortion(sid, today, logs, perDay)
  const g = wordsGoal(map, logs, today, perDay)
  const [showKnown, setShowKnown] = useState(false)
  const savePace = (n: number) => { const info = readInfo(settings); return saveSettings(withInfo(settings, { ...(info ?? { done: true }), wordsPerDay: n as 5 | 10 | 15 })) }

  return (
    <div ref={box}>
      <PageHead eyebrow={`${perDay} new words a day · ${PACKS.length} packs`} title={<>Words<span className="text-orange">.</span></>}
        right={<div className="hidden items-center gap-3 md:flex"><Link to="/add" className="btn btn-primary">+ Add a word</Link><ModeSwitch mode={mode} setMode={setMode} /></div>} />

      {access.teacher && profile!.role === 'teacher' && <StudentWordsLinks />}

      <div className="mb-6 flex items-center justify-between gap-3 md:hidden"><ModeSwitch mode={mode} setMode={setMode} /><Link to="/add" className="btn btn-primary !min-h-10">+ Add</Link></div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <Donut total={g.goal} center={`${g.learned}`} sub={`of ${g.goal} words`} parts={[
                { value: g.learned, color: 'var(--color-matcha)', label: 'Got it' },
                { value: g.notYet, color: 'var(--color-orange)', label: 'Not yet' },
              ]} />
              <ul className="flex flex-col gap-1.5 text-sm font-semibold">
                <li><Dot c="var(--color-matcha)" />Learned · <b>{g.learned}</b></li>
                <li><Dot c="var(--color-orange)" />Learning · <b>{g.notYet}</b></li>
                <li className="text-muted"><Dot c="var(--fg)" /><span lang="uk">Вже знаю · <b>{g.known}</b> <span className="text-xs">(не в меті)</span></span></li>
              </ul>
            </div>
            {(PACES as readonly number[]).includes(perDay)
              ? <PaceSwitch perDay={perDay} daysLeft={g.daysLeft} goal={g.goal} onChange={(n) => void savePace(n)} />
              : <p className="border-t border-line pt-3 text-xs text-muted" lang="uk">Зараз фокус на мові тесту: {perDay} нових слова на день + 2 слова математики GAP. Знаєш слово — натисни «I knew it», і прийде інше.</p>}
          </Card>
          <Link to="/words/how" className="group block">
            <Card tone="ink" className="flex h-full flex-col justify-between gap-4 transition group-hover:-translate-y-0.5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-60">Memo</div>
                <div className="h-title mt-1 text-2xl">How words work</div>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm font-semibold" lang="uk">
                  <li>· Нові слова — по {perDay} на день (темп обираєш сам)</li>
                  <li>· Вивчені повертаються на повторення самі</li>
                  <li>· Нічого не треба пам’ятати — усе буде в Today</li>
                </ul>
              </div>
              <span className="text-sm font-bold underline">Read the memo →</span>
            </Card>
          </Link>
        </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold md:col-span-2" lang="uk">
          <input type="checkbox" checked={showKnown} onChange={(e) => setShowKnown(e.target.checked)} className="h-4 w-4 accent-[var(--color-orange)]" />
          Показати слова, які я вже знаю{g.known ? ` · ${g.known}` : ''}
        </label>
        {PACKS.map((p) => {
          const all = words.filter((w) => w.pack === p.pack)
          // only the words she really met: learned, still learning, and (if she wants) the ones she already knew
          // the teacher sees every word of a theme at any time, nothing blurred
          const met = access.teacher ? all : all.filter((w) => { const st = map.get(w.id)?.status ?? 'new'; return st === 'learned' || st === 'not_yet' || (showKnown && st === 'known') })
          const next = access.teacher ? [] : all.filter((w) => (map.get(w.id)?.status ?? 'new') === 'new').slice(0, 3)
          const s = wordStats(all, map, today)
          const pp = packProgress(p, map, perDay)
          const wk = weeks.find((w) => w.n === p.week)
          const isNow = week?.n === p.week
          const locked = !access.isOpen(p.week)
          const studentLocked = !(p.week <= access.cur || access.unlocked.has(p.week))
          return (
            <Card key={p.pack} tone={isNow ? 'orange' : 'card'} className={`flex flex-col gap-4 ${locked ? 'opacity-60' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider opacity-70">Pack {p.pack} · {p.weekLabel}</div>
                  <div className="h-title mt-1 text-2xl">{p.title}</div>
                  <div className="text-sm font-semibold opacity-80">{p.why}</div>
                </div>
                {isNow ? <Pill tone="line">this week</Pill> : studentLocked && wk ? <Pill>{access.teacher ? `у учня з ${wk.start.slice(8)}.${wk.start.slice(5, 7)}` : `🔒 ${fmtEn(wk.start)}`}</Pill> : null}
              </div>
              {p.goal ? <>
                <Bar parts={[
                  { value: pp.done, color: 'var(--color-matcha)' },
                  { value: Math.min(s.notYet, pp.target - pp.done), color: isNow ? 'var(--color-orange-700)' : 'var(--color-orange)' },
                  { value: Math.max(0, pp.target - pp.done - s.notYet), color: 'transparent' },
                ]} />
                <div className="text-sm font-semibold">{pp.done}/{pp.target} new words learned · {s.notYet} learning · {s.due} to review{showKnown && s.known ? <span lang="uk"> · вже знаю {s.known}</span> : null}</div>
              </> : <>
                <Bar parts={[
                  { value: s.known, color: isNow ? 'var(--color-ink)' : 'var(--fg)' },
                  { value: s.learned, color: 'var(--color-matcha)' },
                  { value: s.notYet, color: isNow ? 'var(--color-orange-700)' : 'var(--color-orange)' },
                  { value: s.fresh, color: 'transparent' },
                ]} />
                <div className="text-sm font-semibold">{pp.done}/{pp.target} done · {s.notYet} not yet · {s.due} to review</div>
              </>}
              {!locked && <div className="flex flex-wrap gap-2">
                {s.remaining + s.due > 0 && <Link className={`btn ${isNow ? 'btn-dark' : 'btn-primary'}`} to={`/study?set=pack&pack=${p.pack}`}>{s.known + s.learned === 0 ? 'Start' : 'Continue'}</Link>}
                {s.learned > 0 && <Link className="btn btn-ghost" to={`/study?set=review&pack=${p.pack}`}>Review learned</Link>}
                <button className="btn" onClick={() => setOpen(open === p.pack ? null : p.pack)}>{open === p.pack ? 'Hide list' : 'List'}</button>
              </div>}
              {locked && <><div className="text-sm font-semibold" lang="uk">Відкриється за програмою{wk ? ` ${fmtEn(wk.start)}` : ''}.</div><Teaser words={next} /></>}
              {open === p.pack && <WordList words={met} map={map} sid={sid} next={pp.finished ? [] : next} teacher={access.teacher} />}
            </Card>
          )
        })}

        {/* GAP maths: a separate daily stream (2 a day from week 5), not part of the weekly packs */}
        {readInfo(settings)?.tests !== 'en' && (() => {
          const got = MATH_WORDS.filter((d) => map.has(d.id))
          const started = weeks.find((w) => w.n === MATH_FROM_WEEK)
          const learned = got.filter((d) => ['learned', 'known'].includes(map.get(d.id)!.status)).length
          return (
            <Card className="flex flex-col gap-3 md:col-span-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-muted">Every day · from Week {MATH_FROM_WEEK}</div>
                  <div className="h-title mt-1 text-2xl">GAP maths · {MATH_PER_DAY} a day</div>
                  <div className="text-sm text-muted" lang="uk">Англійська математичних задач GAP: sum, difference, at least, per… Приходять у щоденних картках разом зі словами тижня.</div>
                </div>
                <span className="shrink-0 rounded-full bg-fg px-3 py-1 text-xs font-black text-bg">GAP</span>
              </div>
              <Bar parts={[{ value: learned, color: 'var(--color-matcha)' }, { value: got.length - learned, color: 'var(--color-orange)' }, { value: MATH_WORDS.length - got.length, color: 'transparent' }]} />
              <div className="text-sm font-semibold">{learned}/{MATH_WORDS.length} learned{got.length - learned ? ` · ${got.length - learned} learning` : ''}{!got.length && started ? <span lang="uk"> · стартує {fmtEn(started.start)}</span> : null}</div>
              <div><button className="btn" onClick={() => setOpen(open === 'maths' ? null : 'maths')}>{open === 'maths' ? 'Hide list' : 'List'}</button></div>
              {open === 'maths' && <WordList words={(access.teacher ? MATH_WORDS : got).map(dictWord)} map={map} sid={sid} next={[]} teacher={access.teacher} />}
            </Card>
          )
        })()}

        <Card tone="matcha" className="flex flex-col gap-4 md:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider opacity-70">Your own</div>
              <div className="h-title mt-1 text-2xl">My words · {mine.length}</div>
              <div className="text-sm font-semibold opacity-80" lang="uk">Слова, які ти додала сама. Вони йдуть першими серед нових у «Today». Порада: виділи незнайоме слово в будь-якому тексті → «+ My words».</div>
            </div>
            <Link to="/add" className="btn btn-dark">+ Add</Link>
          </div>
          {mine.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Link className="btn btn-dark" to="/study?set=mine">Study my words</Link>
              <button className="btn btn-ghost" onClick={() => setOpen(open === 'mine' ? null : 'mine')}>{open === 'mine' ? 'Hide list' : 'Edit list'}</button>
            </div>
          )}
          {open === 'mine' && (
            <ul className="divide-y divide-ink/15">
              {custom.filter((c) => !c.deleted).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                  <div><span className="font-bold">{c.en}</span> — <span lang="uk">{c.ua}</span>{c.example && <div className="text-sm italic opacity-70">{c.example}</div>}</div>
                  <button className="text-sm font-bold underline" onClick={() => { if (confirm(`Delete “${c.en}”?`)) void updateCustomWord(c, { deleted: true }) }}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  )
}

function WordList({ words, map, sid, next, teacher = false }: { words: Word[]; map: Map<string, WordProgress>; sid: string; next: Word[]; teacher?: boolean }) {
  const label = { new: '', not_yet: 'learning', learned: 'learned', known: 'knew it' } as const
  return (
    <div className="rounded-2xl bg-card p-3 text-fg">
      {words.length === 0 && <p className="py-2 text-sm text-muted" lang="uk">Тут з’являться слова, які ти почнеш вчити.</p>}
      <ul className="divide-y divide-line">
        {words.map((w) => {
          const st = map.get(w.id)?.status ?? 'new'
          return (
            <li key={w.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div className="min-w-0 flex-1">{isPair(w) ? <WordScheme w={w} /> : <div><span className="font-bold">{w.en}</span> <Ua>— {w.ua}</Ua></div>}<WordTags w={w} short className="mt-0.5" /></div>
              <div className="flex shrink-0 items-center gap-2">
                {label[st] && <Pill tone={st === 'not_yet' ? 'orange' : st === 'learned' ? 'matcha' : 'line'}>{label[st]}</Pill>}
                {!teacher && <button className="text-xs font-bold underline" title="Put back to new" onClick={() => void resetWord(sid, w.id)}>reset</button>}
              </div>
            </li>
          )
        })}
      </ul>
      <Teaser words={next} />
    </div>
  )
}

/** A hint that more words of this theme are coming: a few blurred lines, not the whole list. */
function Teaser({ words }: { words: Word[] }) {
  if (!words.length) return null
  return (
    <div className="mt-1" aria-hidden>
      <ul className="pointer-events-none select-none blur-[4px]">
        {words.map((w) => <li key={w.id} className="py-1.5 text-sm"><span className="font-bold">{w.en}</span> — {w.ua}</li>)}
      </ul>
      <p className="text-xs font-semibold text-muted" lang="uk">Далі — нові слова цієї теми. Скільки встигнеш — залежить від твого темпу.</p>
    </div>
  )
}

/** Her pace: 5, 10 or 15 new words a day. The goal is recalculated from the days left. */
function PaceSwitch({ perDay, daysLeft, goal, onChange }: { perDay: number; daysLeft: number; goal: number; onChange: (n: number) => void }) {
  return (
    <div className="border-t border-line pt-3" lang="uk">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">Мій темп:</span>
        {PACES.map((n) => <button key={n} onClick={() => n !== perDay && onChange(n)} className={`rounded-full px-3 py-1 text-sm font-bold ${n === perDay ? 'bg-fg text-bg' : 'border border-line'}`}>{n} / день</button>)}
      </div>
      <p className="mt-1.5 text-xs text-muted">{daysLeft > 0 ? `До кінця програми ${daysLeft} дн. → мета ${goal} слів. Зміниш темп — мета перерахується. «+5» понад норму — це випередження.` : 'Програма слів завершена — вчи у своєму темпі.'}</p>
    </div>
  )
}

export function ModeSwitch({ mode, setMode }: { mode: 'en_ua' | 'ua_en'; setMode: (m: 'en_ua' | 'ua_en') => void }) {
  return (
    <div className="inline-flex rounded-full border border-line p-1 text-sm font-bold">
      {(['en_ua', 'ua_en'] as const).map((m) => (
        <button key={m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 ${mode === m ? 'bg-fg text-bg' : ''}`}>
          {m === 'en_ua' ? 'EN → UA' : 'UA → EN'}
        </button>
      ))}
    </div>
  )
}

const Dot = ({ c }: { c: string }) => <span className="mr-1.5 inline-block h-2 w-2 rounded-full border border-line align-middle" style={{ background: c }} />
