import { useEffect, useState } from 'react'
import { useSession } from '../app/session'
import { getTheme, setTheme, type Theme } from '../app/theme'
import { useSettings, useSyncState } from '../lib/hooks'
import { saveSettings } from '../lib/repo'
import { syncNow } from '../lib/sync'
import { PageHead, Card, Ua } from '../ui/kit'
import { readInfo, withInfo, examPlan, TESTS_UA } from '../lib/info'
import { addDays } from '../lib/dates'
import { playWord, setWordVoice, wordVoice, type WordVoice } from '../lib/speech'

export default function Settings() {
  const { profile, cloud, signOut, updateName, setLocalRole } = useSession()
  const isT = profile!.role === 'teacher'
  const settings = useSettings(profile!.id)
  const sync = useSyncState()
  const [name, setName] = useState(profile!.name)
  const [a1, setA1] = useState(settings.attempt1)
  const [a2, setA2] = useState(settings.attempt2)
  const [theme, setT] = useState<Theme>(getTheme())
  const [msg, setMsg] = useState('')
  useEffect(() => { setA1(settings.attempt1); setA2(settings.attempt2) }, [settings.attempt1, settings.attempt2])

  const L = (en: string, ua: string) => (isT ? ua : en)

  return (
    <div className="mx-auto max-w-xl">
      <PageHead title={<>{L('Settings', 'Налаштування')}<span className="text-orange">.</span></>} />
      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">{L('Name', "Ім'я")}</span>
            <div className="flex gap-2"><input className="field" value={name} onChange={(e) => setName(e.target.value)} />
              <button className="btn btn-dark" disabled={!name.trim() || name === profile!.name} onClick={async () => { await updateName(name.trim()); setMsg('✓') }}>{L('Save', 'Зберегти')}</button></div>
          </label>
          {profile!.email && <div className="text-sm text-muted">{profile!.email}</div>}
        </Card>

        {!isT && (
          <Card className="flex flex-col gap-3">
            <div className="text-sm font-bold">{examPlan(settings).attempts === 1 ? 'Exam date' : 'Exam dates'} <Ua className="text-xs font-semibold">· якщо дату перенесли — зміни тут, відлік днів оновиться</Ua></div>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Attempt 1</span>
              <input type="date" className="field !w-auto" value={a1} onChange={(e) => setA1(e.target.value)} />
            </label>
            {examPlan(settings).attempts === 2 && <label className="flex items-center justify-between gap-3 text-sm"><span>Attempt 2</span>
              <input type="date" className="field !w-auto" value={a2} min={a1} onChange={(e) => setA2(e.target.value)} />
            </label>}
            {examPlan(settings).attempts === 2 && a2 <= a1 && <p className="text-xs font-bold text-orange-700 dark:text-[#ff7a4a]">Attempt 2 must be after attempt 1.</p>}
            {(a1 !== settings.attempt1 || a2 !== settings.attempt2 || !examPlan(settings).dateKnown) && <button className="btn btn-primary self-end" disabled={!a1 || (examPlan(settings).attempts === 2 && a2 <= a1)} onClick={() => { const a2fix = a2 > a1 ? a2 : addDays(a1, 16); const s1 = { ...settings, attempt1: a1, attempt2: a2fix }; const inf = readInfo(settings); void saveSettings(inf ? withInfo(s1, { ...inf, dateKnown: true }) : s1) }}>Save dates</button>}
          </Card>
        )}

        {!isT && <MyQuestionnaire />}

        <VoicePicker teacher={isT} />

        <Card className="flex flex-col gap-3">
          <div className="text-sm font-bold">{L('Theme', 'Тема')}</div>
          <div className="inline-flex self-start rounded-full border border-line p-1 text-sm font-bold">
            {(['auto', 'light', 'dark'] as Theme[]).map((t) => (
              <button key={t} onClick={() => { setTheme(t); setT(t) }} className={`rounded-full px-4 py-1.5 ${theme === t ? 'bg-fg text-bg' : ''}`}>
                {isT ? { auto: 'Авто', light: 'Світла', dark: 'Темна' }[t] : t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </Card>

        {!isT && cloud && (
          <Card className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <b>Sync:</b> {{ idle: 'up to date', syncing: 'syncing…', offline: 'offline — changes are saved on this device', error: 'paused', local: 'local mode' }[sync.state] ?? sync.state}
              {sync.pending > 0 && sync.missing.length > 0 && <div className="text-xs text-muted" lang="uk">{sync.pending} позначок збережено на цьому пристрої. Вони відправляться автоматично після оновлення сервера (SQL 003).</div>}
              {sync.pending > 0 && sync.missing.length === 0 && <div className="text-xs text-muted">{sync.pending} changes waiting to be sent</div>}
              {sync.lastError && <div className="text-xs text-orange-700">{sync.lastError}</div>}
            </div>
            <button className="btn btn-ghost" onClick={() => void syncNow()}>Sync now</button>
          </Card>
        )}

        {!cloud && (
          <Card tone="line" className="flex flex-col gap-3">
            <div className="text-sm font-bold">Локальний режим (без Supabase)</div>
            <p className="text-sm text-muted" lang="uk">Дані лише на цьому пристрої. Для перегляду можна перемкнути роль:</p>
            <div className="flex gap-2">
              <button className={`btn ${!isT ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setLocalRole('student')}>Учениця</button>
              <button className={`btn ${isT ? 'btn-dark' : 'btn-ghost'}`} onClick={() => setLocalRole('teacher')}>Викладачка</button>
            </div>
          </Card>
        )}

        {cloud && <button className="btn btn-ghost self-start" onClick={() => void signOut()}>{L('Sign out', 'Вийти')}</button>}
        {msg && <span className="text-sm">{msg}</span>}
        <p className="text-xs text-muted">SCIO Trainer · ABROAD · v0.1 · build {__BUILD__}</p>
      </div>
    </div>
  )
}

/** The student's own questionnaire: what she answered, and a comment for the teacher she can change any time. */
function MyQuestionnaire() {
  const { profile } = useSession()
  const settings = useSettings(profile!.id)
  const info = readInfo(settings)
  const [comment, setComment] = useState(info?.comment ?? '')
  const [saved, setSaved] = useState(false)
  useEffect(() => { setComment(readInfo(settings)?.comment ?? '') }, [settings.updated_at]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card className="flex flex-col gap-3">
      <div className="text-sm font-bold">My questionnaire <Ua className="text-xs font-semibold">· твоя анкета</Ua></div>
      {info ? (
        <ul className="text-sm text-muted">
          <li>Test: <b className="text-fg">{info.tests ? TESTS_UA[info.tests] : '—'}</b></li>
          <li>Preparing: <b className="text-fg">{info.mode ? (info.mode === 'self' ? 'on my own' : 'with a teacher') : '—'}</b></li>
        </ul>
      ) : <p className="text-xs text-muted" lang="uk">Анкету ще не заповнено — викладач може зробити це разом із тобою.</p>}
      <label className="flex flex-col gap-1 text-sm"><span className="font-semibold">A comment for your teacher <Ua className="text-xs">· що важливо знати: що складно, чого хочеш</Ua></span>
        <textarea className="field min-h-20" value={comment} onChange={(e) => { setComment(e.target.value); setSaved(false) }} placeholder="e.g. Listening is the hardest for me" />
      </label>
      <button className="btn btn-dark self-end" disabled={comment === (info?.comment ?? '')} onClick={async () => { await saveSettings(withInfo(settings, { ...(info ?? { done: true }), comment: comment.trim() || undefined })); setSaved(true) }}>{saved ? 'Saved ✓' : 'Save'}</button>
    </Card>
  )
}

/** Which voice reads the programme words on the cards: American or British, female or male. */
function VoicePicker({ teacher }: { teacher: boolean }) {
  const [v, setV] = useState<WordVoice>(wordVoice())
  const accent = v.slice(0, 2) as 'us' | 'gb'
  const gender = v.slice(3) as 'f' | 'm'
  const pick = (a: 'us' | 'gb', g: 'f' | 'm') => {
    const nv = `${a}-${g}` as WordVoice
    setWordVoice(nv); setV(nv)
    playWord({ id: 'p1-01', en: 'threaten → threatening', pack: 1 }) // a sample in the new voice
  }
  const seg = (on: boolean) => `rounded-full px-4 py-1.5 ${on ? 'bg-fg text-bg' : ''}`
  return (
    <Card className="flex flex-col gap-3">
      <div className="text-sm font-bold">{teacher ? 'Озвучка слів' : 'Word voice'} <span className="text-xs font-semibold text-muted" lang="uk">· голос, що читає слова в картках</span></div>
      <div className="flex flex-wrap gap-2">
        <div className="inline-flex rounded-full border border-line p-1 text-sm font-bold">
          <button className={seg(accent === 'us')} onClick={() => pick('us', gender)}>American</button>
          <button className={seg(accent === 'gb')} onClick={() => pick('gb', gender)}>British</button>
        </div>
        <div className="inline-flex rounded-full border border-line p-1 text-sm font-bold">
          <button className={seg(gender === 'f')} onClick={() => pick(accent, 'f')}>{teacher ? 'Жіночий' : 'Female'}</button>
          <button className={seg(gender === 'm')} onClick={() => pick(accent, 'm')}>{teacher ? 'Чоловічий' : 'Male'}</button>
        </div>
        <button className="btn btn-ghost !min-h-10" onClick={() => pick(accent, gender)}>▶ {teacher ? 'Послухати' : 'Listen'}</button>
      </div>
      <p className="text-xs text-muted" lang="uk">Слова з програми записані заздалегідь і звучать однаково на всіх пристроях. Свої слова читає голос телефона.</p>
    </Card>
  )
}
