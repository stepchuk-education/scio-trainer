import { useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSession } from '../../app/session'
import { db, uid } from '../../lib/db'
import { useSettings, useSyncState } from '../../lib/hooks'
import { saveOwnResult, saveSettings } from '../../lib/repo'
import { readInfo, withInfo, type StudentInfo, type Tests, type WorkMode } from '../../lib/info'
import { addDays, isoDay } from '../../lib/dates'
import { supabase } from '../../lib/supabase'

/** Shows the questionnaire once, to a new student: no answers yet and no activity on the server. */
export function OnboardingGate() {
  const { profile } = useSession()
  const sync = useSyncState()
  const sid = profile?.id ?? ''
  const state = useLiveQuery(async () => {
    const s = await db.student_settings.get(sid)
    const n = (await db.review_log.where('student_id').equals(sid).count()) + (await db.item_attempts.where('student_id').equals(sid).count())
    return { info: s ? readInfo(s) : null, n }
  }, [sid])
  const [closed, setClosed] = useState(false)
  if (!profile || profile.role !== 'student' || closed || !state) return null
  if (supabase && !sync.synced) return null       // wait for the server's data first
  if (state.info?.done || state.n > 0) return null  // filled in, or an existing student
  return <Onboarding onDone={() => setClosed(true)} />
}

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const { profile, updateName } = useSession()
  const sid = profile!.id
  const settings = useSettings(sid)
  const [name, setName] = useState(profile?.name ?? '')
  const [address, setAddress] = useState<'she' | 'he' | null>(null)
  const [tests, setTests] = useState<Tests | null>(null)
  const [dateKnown, setDateKnown] = useState(true)
  const [date, setDate] = useState(settings.attempt1)
  const [attempts, setAttempts] = useState<'1' | '2'>('1')
  const [date2, setDate2] = useState(settings.attempt2)
  const [prev, setPrev] = useState<'no' | 'yes' | null>(null)
  const [prevNow, setPrevNow] = useState<'now' | 'later'>('later')
  const [res, setRes] = useState({ exam: 'en' as 'en' | 'gap', date: '', correct: '', wrong: '', skipped: '', percentile: '' })
  const [mode, setMode] = useState<WorkMode | null>(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const ready = name.trim() && address && tests && mode && prev && (!dateKnown || date)

  const save = async () => {
    if (!ready) return
    setBusy(true)
    try {
      if (name.trim() !== profile?.name) await updateName(name.trim())
      let s = { ...settings }
      if (dateKnown && date) s = { ...s, attempt1: date, attempt2: attempts === '2' && date2 > date ? date2 : s.attempt2 > date ? s.attempt2 : addDays(date, 16) }
      const addedNow = prev === 'yes' && prevNow === 'now' && res.date && res.correct !== ''
      const info: StudentInfo = { done: true, address: address!, tests: tests!, dateKnown, attempts: attempts === '2' ? 2 : 1, mode: mode!, prev: prev === 'no' ? 'no' : addedNow ? 'added' : 'later', comment: comment.trim() || undefined, at: isoDay() }
      await saveSettings(withInfo(s, info))
      if (addedNow) {
        const n = (x: string) => Math.max(0, Number(x) || 0)
        const c = n(res.correct), w = n(res.wrong), k = n(res.skipped)
        await saveOwnResult({ id: uid(), student_id: sid, exam: res.exam, kind: 'real', date: res.date, correct: c, wrong: w, skipped: k, wf_filled: null, score: Math.round((c - w / 3) * 100) / 100, percentile: res.percentile === '' ? null : n(res.percentile), by_section: null, note: 'попередня спроба · з анкети', updated_at: '', deleted: false })
      }
      onDone()
    } finally { setBusy(false) }
  }

  const she = address !== 'he'
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex max-w-xl flex-col gap-6 px-5 py-10">
        <div>
          <div className="eyebrow mb-2">Before we start · 1 minute</div>
          <h1 className="h-display text-4xl md:text-5xl">Hi<span className="text-orange">!</span> A few questions.</h1>
          <p className="mt-2 text-sm text-muted" lang="uk">Щоб платформа підлаштувалась під тебе. Усе можна змінити пізніше разом із викладачем.</p>
        </div>

        <Q title="Your name" ua="Як тебе звати?">
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        </Q>

        <Q title="How should we address you?" ua="Як до тебе звертатися українською?">
          <Choice value={address} set={setAddress} opts={[['she', 'Вона · «ти вивчила»'], ['he', 'Він · «ти вивчив»']]} />
        </Q>

        <Q title="Which test are you preparing for?" ua="До якого тесту готуєшся?">
          <Choice value={tests} set={setTests} opts={[['en', 'English'], ['gap', 'GAP (OSP)'], ['both', 'Both']]} />
        </Q>

        <Q title="When is your exam?" ua="Дата першої спроби">
          {dateKnown && <input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />}
          <label className="mt-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#FA841A]" checked={!dateKnown} onChange={(e) => setDateKnown(!e.target.checked)} /><span lang="uk">Ще не знаю</span></label>
        </Q>

        <Q title="How many attempts do you plan?" ua="Скільки разів плануєш складати? Кожна спроба платна — вирішуй сама, це можна змінити пізніше.">
          <Choice value={attempts} set={setAttempts} opts={[['1', 'One attempt'], ['2', 'Two attempts']]} />
          {attempts === '2' && dateKnown && <label className="mt-2 flex flex-col gap-1 text-sm font-semibold">Date of attempt 2<input type="date" className="field" value={date2} min={date} onChange={(e) => setDate2(e.target.value)} /></label>}
        </Q>

        <Q title="Have you taken SCIO before?" ua={she ? 'Чи вже складала SCIO?' : 'Чи вже складав SCIO?'}>
          <Choice value={prev} set={setPrev} opts={[['no', 'No, this is my first time'], ['yes', 'Yes']]} />
          {prev === 'yes' && (
            <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-line p-4">
              <Choice value={prevNow} set={setPrevNow} opts={[['now', 'Add my results now'], ['later', 'Later']]} />
              {prevNow === 'later' && <p className="text-xs text-muted" lang="uk">Добре! Результати можна внести пізніше — або їх внесе викладач.</p>}
              {prevNow === 'now' && (
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <label className="col-span-2 flex flex-col gap-1 font-semibold">Test<Choice value={res.exam} set={(v) => setRes({ ...res, exam: v })} opts={[['en', 'English'], ['gap', 'GAP']]} /></label>
                  <Num label="Date" type="date" v={res.date} set={(v) => setRes({ ...res, date: v })} span />
                  <Num label="Correct" v={res.correct} set={(v) => setRes({ ...res, correct: v })} />
                  <Num label="Wrong" v={res.wrong} set={(v) => setRes({ ...res, wrong: v })} />
                  <Num label="Skipped" v={res.skipped} set={(v) => setRes({ ...res, skipped: v })} />
                  <Num label="Percentile (optional)" v={res.percentile} set={(v) => setRes({ ...res, percentile: v })} />
                </div>
              )}
            </div>
          )}
        </Q>

        <Q title="How will you prepare?" ua="Як ти готуватимешся?">
          <Choice value={mode} set={setMode} opts={[['self', 'On my own · самостійно'], ['teacher', 'With a teacher · з викладачем']]} />
        </Q>

        <Q title="Anything else?" ua="Що важливо знати викладачу? (необов'язково)">
          <textarea className="field min-h-20" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="e.g. I struggle with listening" />
        </Q>

        <button className="btn btn-primary self-start" disabled={!ready || busy} onClick={() => void save()}>{busy ? '…' : 'Start →'}</button>
      </div>
    </div>
  )
}

const Q = ({ title, ua, children }: { title: string; ua: string; children: ReactNode }) => (
  <section>
    <div className="font-black">{title}</div>
    <div className="mb-2 text-xs text-muted" lang="uk">{ua}</div>
    {children}
  </section>
)

function Choice<T extends string>({ value, set, opts }: { value: T | null; set: (v: T) => void; opts: Array<[T, string]> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {opts.map(([v, l]) => (
        <button key={v} type="button" onClick={() => set(v)} className={`rounded-full px-4 py-2 text-sm font-bold transition ${value === v ? 'bg-fg text-bg' : 'border border-line hover:border-fg'}`}>{l}</button>
      ))}
    </div>
  )
}

const Num = ({ label, v, set, type = 'number', span }: { label: string; v: string; set: (v: string) => void; type?: string; span?: boolean }) => (
  <label className={`flex flex-col gap-1 font-semibold ${span ? 'col-span-2' : ''}`}>{label}<input className="field" type={type} min={0} value={v} onChange={(e) => set(e.target.value)} /></label>
)
