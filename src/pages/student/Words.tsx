import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useAccess, useAllWords, useCustomWords, useLogs, useProgressMap, useSettings, useToday } from '../../lib/hooks'
import { dailyPortion } from '../../lib/dailyWords'
import { BASE_COUNT, PACKS } from '../../lib/words'
import { currentWeek, getWeeks } from '../../lib/program'
import { fmtEn } from '../../lib/dates'
import { wordStats } from '../../lib/stats'
import { resetWord, updateCustomWord } from '../../lib/repo'
import { Bar, Card, PageHead, Pill, Ua } from '../../ui/kit'
import { useCardMode } from './useCardMode'
import Donut from '../../ui/Donut'
import { WordScheme, isPair } from '../../ui/WordScheme'
import type { Word, WordProgress } from '../../lib/types'
import { dictCounts, useScioDict } from './ScioDict'

export default function Words() {
  const { profile } = useSession()
  const sid = profile!.id
  const today = useToday()
  const settings = useSettings(sid)
  const words = useAllWords(sid)
  const custom = useCustomWords(sid)
  const map = useProgressMap(sid)
  const [mode, setMode] = useCardMode()
  const [open, setOpen] = useState<number | 'mine' | null>(null)
  const week = currentWeek(today, settings.attempt2)
  const weeks = getWeeks(settings.attempt2)
  const mine = words.filter((w) => w.pack === 'mine')
  const access = useAccess(sid, profile!.role === 'teacher')
  const dict = useScioDict()
  const logs = useLogs(sid)
  const portion = dailyPortion(sid, today, logs)
  // new words she can open today (the same order the cards use); the rest wait for the next days
  const upcoming = new Set(words.filter((w) => typeof w.pack === 'number' && access.isOpen(PACKS.find((p) => p.pack === w.pack)?.week ?? 99) && (map.get(w.id)?.status ?? 'new') === 'new').slice(0, portion.left).map((w) => w.id))

  return (
    <div>
      <PageHead eyebrow={`${BASE_COUNT} words · ${PACKS.length} packs`} title={<>Words<span className="text-orange">.</span></>}
        right={<div className="hidden items-center gap-3 md:flex"><Link to="/add" className="btn btn-primary">+ Add a word</Link><ModeSwitch mode={mode} setMode={setMode} /></div>} />

      <div className="mb-6 flex items-center justify-between gap-3 md:hidden"><ModeSwitch mode={mode} setMode={setMode} /><Link to="/add" className="btn btn-primary !min-h-10">+ Add</Link></div>

      {(() => { const st = wordStats(words.filter((w) => w.pack !== 'mine'), map, today); return (
        <div className="mb-6 grid gap-4 md:grid-cols-2">
          <Card className="flex flex-wrap items-center gap-6">
            <Donut total={st.total} center={`${st.known + st.learned}`} sub={`of ${st.total} done`} parts={[
              { value: st.known, color: 'var(--fg)', label: 'Knew it' },
              { value: st.learned, color: 'var(--color-matcha)', label: 'Got it' },
              { value: st.notYet, color: 'var(--color-orange)', label: 'Not yet' },
            ]} />
            <ul className="flex flex-col gap-1.5 text-sm font-semibold">
              <li><Dot c="var(--fg)" />Knew it · <b>{st.known}</b></li>
              <li><Dot c="var(--color-matcha)" />Got it · <b>{st.learned}</b></li>
              <li><Dot c="var(--color-orange)" />Not yet · <b>{st.notYet}</b></li>
              <li><Dot c="transparent" />New · <b>{st.fresh}</b></li>
            </ul>
          </Card>
          <Link to="/words/how" className="group block">
            <Card tone="ink" className="flex h-full flex-col justify-between gap-4 transition group-hover:-translate-y-0.5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-60">Memo</div>
                <div className="h-title mt-1 text-2xl">How words work</div>
                <ul className="mt-3 flex flex-col gap-1.5 text-sm font-semibold" lang="uk">
                  <li>· Нові слова — по 5 на день</li>
                  <li>· Вивчені повертаються на повторення самі</li>
                  <li>· Нічого не треба пам’ятати — усе буде в Today</li>
                </ul>
              </div>
              <span className="text-sm font-bold underline">Read the memo →</span>
            </Card>
          </Link>
        </div>
      ) })()}
      <div className="grid gap-4 md:grid-cols-2">
        {PACKS.map((p) => {
          const ws = words.filter((w) => w.pack === p.pack)
          const s = wordStats(ws, map, today)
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
              <Bar parts={[
                { value: s.known, color: isNow ? 'var(--color-ink)' : 'var(--fg)' },
                { value: s.learned, color: 'var(--color-matcha)' },
                { value: s.notYet, color: isNow ? 'var(--color-orange-700)' : 'var(--color-orange)' },
                { value: s.fresh, color: 'transparent' },
              ]} />
              <div className="text-sm font-semibold">{s.known + s.learned}/{s.total} done · {s.notYet} not yet · {s.due} to review</div>
              {!locked && <div className="flex flex-wrap gap-2">
                {s.remaining + s.due > 0 && <Link className={`btn ${isNow ? 'btn-dark' : 'btn-primary'}`} to={`/study?set=pack&pack=${p.pack}`}>{s.known + s.learned === 0 ? 'Start' : 'Continue'}</Link>}
                {s.learned > 0 && <Link className="btn btn-ghost" to={`/study?set=review&pack=${p.pack}`}>Review learned</Link>}
                <button className="btn" onClick={() => setOpen(open === p.pack ? null : p.pack)}>{open === p.pack ? 'Hide list' : 'List'}</button>
              </div>}
              {locked && <div className="text-sm font-semibold" lang="uk">Відкриється за програмою{wk ? ` ${fmtEn(wk.start)}` : ''}.</div>}
              {open === p.pack && <WordList words={ws} map={map} sid={sid} upcoming={upcoming} />}
            </Card>
          )
        })}

        {(() => { const c = dictCounts(dict.entries, map); return (
          <Card tone="ink" className="flex flex-col gap-4 md:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-70">Extra · any day</div>
                <div className="h-title mt-1 text-2xl">SCIO dictionary · {c.total}</div>
                <div className="text-sm font-semibold opacity-80" lang="uk">Слова з відкритих тестів SCIO і мова самих питань, з рівнем B1–C2. Зробив(ла) норму на сьогодні — бери ще 5. «Знаю» одразу перевіряємо, тож рахуються лише справді нові.</div>
              </div>
            </div>
            <Bar parts={[{ value: c.known, color: 'var(--color-grey-300)' }, { value: c.learned, color: 'var(--color-matcha)' }, { value: c.notYet, color: 'var(--color-orange)' }, { value: c.total - c.known - c.learned - c.notYet, color: 'transparent' }]} />
            <div className="text-sm font-semibold" lang="uk">знаю {c.known} · вивчено {c.learned} · вчу {c.notYet}</div>
            <div className="flex flex-wrap gap-2"><Link className="btn btn-primary" to="/study?set=scio">Ще 5 слів</Link><Link className="btn btn-ghost !border-bg/40 !text-bg" to="/words/scio">Відкрити словник</Link></div>
          </Card>
        ) })()}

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

function WordList({ words, map, sid, upcoming }: { words: Word[]; map: Map<string, WordProgress>; sid: string; upcoming: Set<string> }) {
  const label = { new: '', not_yet: 'not yet', learned: 'learned', known: 'knew it' } as const
  return (
    <ul className="divide-y divide-line rounded-2xl bg-card p-3 text-fg">
      {words.map((w) => {
        const st = map.get(w.id)?.status ?? 'new'
        const later = st === 'new' && !upcoming.has(w.id)
        return (
          <li key={w.id} className={`flex items-center justify-between gap-3 py-2 text-sm ${later ? 'pointer-events-none select-none opacity-50 blur-[3px]' : ''}`} aria-hidden={later}>
            <div className="flex min-w-0 flex-1 items-start gap-1">{isPair(w) ? <WordScheme w={w} /> : <div><span className="font-bold">{w.en}</span> <Ua>— {w.ua}</Ua></div>}{w.seen && <span title="Seen in a real Scio test" className="ml-1 text-orange-700">●</span>}</div>
            <div className="flex shrink-0 items-center gap-2">
              {label[st] && <Pill tone={st === 'not_yet' ? 'orange' : st === 'learned' ? 'matcha' : 'line'}>{label[st]}</Pill>}
              {st === 'new' && !later && <Pill tone="line">today</Pill>}
              {st !== 'new' && <button className="text-xs font-bold underline" title="Put back to new" onClick={() => void resetWord(sid, w.id)}>reset</button>}
            </div>
          </li>
        )
      })}
      {words.some((w) => (map.get(w.id)?.status ?? 'new') === 'new' && !upcoming.has(w.id)) && (
        <li className="py-2 text-xs font-semibold text-muted" lang="uk">Розмиті слова відкриються наступними днями: по 5 нових на день.</li>
      )}
      <li className="pt-2 text-xs text-muted"><span className="text-orange-700">●</span> seen in a real SCIO test</li>
    </ul>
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
