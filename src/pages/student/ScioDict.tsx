import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../app/session'
import { useProgressMap, useSettings } from '../../lib/hooks'
import { readInfo, type Tests } from '../../lib/info'
import { dictFor, dictStatus, packTwin, TOPIC_UA, type DictEntry, type Level, type Topic } from '../../lib/dictionary'
import { Card, PageHead } from '../../ui/kit'
import { LevelChip } from '../../ui/LevelChip'
import type { WordProgress } from '../../lib/types'

/* The SCIO dictionary: every word of her test(s) with its level. Filters by level, topic and what she has done. */

const LEVELS: Level[] = ['B1', 'B2', 'C1', 'C2']
const STATUS_UA = { new: 'нове', known: 'знаю', learned: 'вивчене', not_yet: 'вчу' } as const

export function useScioDict() {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const tests: Tests = profile!.role === 'teacher' ? 'both' : readInfo(settings)?.tests ?? 'both'
  return { tests, entries: useMemo(() => dictFor(tests), [tests]) }
}

export function dictCounts(entries: DictEntry[], map: Map<string, WordProgress>) {
  const c = { total: entries.length, known: 0, learned: 0, notYet: 0 }
  for (const d of entries) { const s = dictStatus(d, map); if (s === 'known') c.known++; else if (s === 'learned') c.learned++; else if (s === 'not_yet') c.notYet++ }
  return c
}

export default function ScioDict() {
  const { profile } = useSession()
  const map = useProgressMap(profile!.id)
  const { tests, entries } = useScioDict()
  const [lv, setLv] = useState<Level | null>(null)
  const [topic, setTopic] = useState<Topic | null>(null)
  const [st, setSt] = useState<keyof typeof STATUS_UA | null>(null)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const list = entries.filter((d) => (!lv || d.level === lv) && (!topic || d.topic === topic) && (!st || dictStatus(d, map) === st)
    && (!q || d.en.toLowerCase().includes(q.toLowerCase()) || d.ua.toLowerCase().includes(q.toLowerCase())))
  const topics = [...new Set(entries.map((d) => d.topic))]
  const c = dictCounts(entries, map)
  const chip = (on: boolean) => `rounded-full px-3 py-1 text-xs font-bold ${on ? 'bg-fg text-bg' : 'border border-line'}`

  return (
    <div lang="uk">
      <PageHead eyebrow={`${entries.length} слів · ${tests === 'both' ? 'English + GAP' : tests === 'en' ? 'English' : 'GAP'}`} title={<>SCIO dictionary<span className="text-orange">.</span></>}
        right={<Link to="/study?set=scio" className="btn btn-primary">Вчити 5 слів</Link>} />
      <p className="-mt-3 mb-4 max-w-2xl text-sm text-muted">Слова з відкритих тестів SCIO, мова самих питань і лексика тем, які SCIO бере постійно. Рівень біля слова — за шкалою CEFR. Знаю: {c.known} · вивчено: {c.learned} · вчу: {c.notYet}.</p>

      <Card className="mb-4 flex flex-col gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Пошук: англійською або українською" className="rounded-xl border border-line bg-bg px-3 py-2" />
        <div className="flex flex-wrap gap-1.5">{LEVELS.map((l) => <button key={l} className={chip(lv === l)} onClick={() => setLv(lv === l ? null : l)}>{l} · {entries.filter((d) => d.level === l).length}</button>)}</div>
        <div className="flex flex-wrap gap-1.5">{topics.map((t) => <button key={t} className={chip(topic === t)} onClick={() => setTopic(topic === t ? null : t)}>{TOPIC_UA[t]}</button>)}</div>
        <div className="flex flex-wrap gap-1.5">{(Object.keys(STATUS_UA) as Array<keyof typeof STATUS_UA>).map((s) => <button key={s} className={chip(st === s)} onClick={() => setSt(st === s ? null : s)}>{STATUS_UA[s]}</button>)}</div>
      </Card>

      <Card className="!p-0">
        <ul className="divide-y divide-line">
          {list.map((d) => {
            const s = dictStatus(d, map)
            return (
              <li key={d.id}>
                <button onClick={() => setOpen(open === d.id ? null : d.id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left">
                  <LevelChip level={d.level} />
                  <span className="min-w-0 flex-1 truncate"><b lang="en">{d.en}</b> <span className="text-muted">— {d.ua}</span></span>
                  {packTwin(d) && s === 'new' && <span className="shrink-0 text-[11px] font-bold text-muted">у наборі</span>}
                  {s !== 'new' && <span className={`shrink-0 text-[11px] font-bold ${s === 'not_yet' ? 'text-accent' : 'text-muted'}`}>{STATUS_UA[s as keyof typeof STATUS_UA]}</span>}
                </button>
                {open === d.id && <DictDetails d={d} tests={tests} />}
              </li>
            )
          })}
          {!list.length && <li className="px-4 py-6 text-center text-sm text-muted">Нічого не знайдено.</li>}
        </ul>
      </Card>
      <p className="mt-4 text-xs text-muted">Рівні A1–B2 — за CEFR-J Wordlist v1.5 (Tono Laboratory, Tokyo University of Foreign Studies); C1–C2 — оцінка викладача. Приклади речень — власні, не з тестів.</p>
    </div>
  )
}

/** Everything about one word. English shows collocations and look-alikes; GAP shows synonyms and antonyms. */
export function DictDetails({ d, tests }: { d: DictEntry; tests: Tests }) {
  const en = tests !== 'gap', gap = tests !== 'en'
  return (
    <div className="pop mx-4 mb-3 rounded-2xl bg-grey-100 px-4 py-3 text-sm dark:bg-ink-800" lang="uk">
      <div className="text-xs font-bold text-muted">{d.pos} · {TOPIC_UA[d.topic]} · {d.tests.en && d.tests.gap ? 'English + GAP' : d.tests.en ? 'English' : 'GAP'}</div>
      {d.example && <p lang="en" className="mt-1 italic">“{d.example}”</p>}
      {en && d.coll.length > 0 && <p className="mt-2"><b>Разом з:</b> <span lang="en">{d.coll.join(' · ')}</span></p>}
      {en && d.confuse && <p className="mt-1"><b>Не плутай:</b> {d.confuse}</p>}
      {gap && d.syn.length > 0 && <p className="mt-2"><b>Синоніми:</b> <span lang="en">{d.syn.join(', ')}</span></p>}
      {gap && d.ant.length > 0 && <p className="mt-1"><b>Антоніми:</b> <span lang="en">{d.ant.join(', ')}</span></p>}
    </div>
  )
}
