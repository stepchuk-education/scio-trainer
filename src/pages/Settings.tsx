import { applyUpdate, checkForUpdate, useUpdate, versionLabel } from '../lib/update'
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
import { setUiSound, tick, uiSoundOn } from '../ui/tick'
import { generateVapid, getRemindHour, isSubscribed, lastPushError, pushSupport, saveVapidPublic, sendTest, setRemindHour, subscribe, syncSubscription, unsubscribe, vapidPublic } from '../lib/push'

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

        <SoundFx teacher={isT} />

        {cloud && <Reminders teacher={isT} userId={profile!.id} />}
        {cloud && isT && <PushKeys />}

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
        <VersionCard />
      </div>
    </div>
  )
}

/** Which version of the app is open on this device — and a check for a newer one. */
function VersionCard() {
  const { needRefresh, checking } = useUpdate()
  const [checked, setChecked] = useState<null | boolean>(null)
  const v = versionLabel()
  return (
    <Card tone="line" className="flex flex-wrap items-center justify-between gap-3" >
      <div lang="uk">
        <div className="text-[11px] font-black uppercase tracking-wider text-muted">Версія застосунку</div>
        <div className="text-sm font-bold">{v.text} <span className="font-semibold text-muted">· {v.sha}</span></div>
        {needRefresh ? <div className="text-xs font-bold text-accent">Є нова версія</div>
          : checked === false ? <div className="text-xs font-semibold text-muted">У тебе найновіша версія ✓</div> : null}
      </div>
      {needRefresh
        ? <button className="btn btn-primary !min-h-9 text-sm" onClick={() => void applyUpdate()}>Оновити</button>
        : <button className="btn btn-ghost !min-h-9 text-sm" disabled={checking} onClick={async () => setChecked(await checkForUpdate())}>{checking ? 'Перевіряю…' : 'Перевірити оновлення'}</button>}
    </Card>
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

/** One switch for every sound effect: clicks, flips, game blips, timers, the hover tick in the teacher's list.
    Words, sentences and listening audio are not effects and always play. */
function SoundFx({ teacher }: { teacher: boolean }) {
  const [on, setOn] = useState(uiSoundOn())
  const flip = () => { setUiSound(!on); setOn(!on); if (!on) tick(1200) }
  return (
    <Card className="flex items-center justify-between gap-3">
      <div className="text-sm">
        <b>{teacher ? 'Звукові ефекти' : 'Sound effects'}</b>
        <div className="text-xs text-muted" lang="uk">Клацання, перевертання карток, звуки в іграх і таймери. Озвучка слів і аудіо завдань працюють завжди.{teacher ? '' : ' В іграх звук можна вимкнути ще й окремо — 🔊 угорі.'}</div>
      </div>
      <button role="switch" aria-checked={on} onClick={flip} className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-matcha' : 'bg-grey-300 dark:bg-ink-800'}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
      </button>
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

/** Push reminders on this device: on/off, a test, and what will come. */
function Reminders({ teacher, userId }: { teacher: boolean; userId: string }) {
  const support = pushSupport()
  const [on, setOn] = useState<boolean | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [hour, setHour] = useState(19)
  // on: the browser is subscribed; then make sure the server has this device too
  useEffect(() => { void isSubscribed().then(async (v) => { setOn(v); if (v && !(await syncSubscription(userId)) && lastPushError) setMsg(`Сервер не зберіг підписку: ${lastPushError}`) }) }, [userId])
  useEffect(() => { if (on && !teacher) void getRemindHour(userId).then(setHour) }, [on, teacher, userId])
  const L = (en: string, ua: string) => (teacher ? ua : en)
  const toggle = async () => {
    setBusy(true); setMsg('')
    if (on) { await unsubscribe(); setOn(false) }
    else {
      const r = await subscribe(userId)
      if (r === 'ok') { setOn(true); setMsg('✓'); if (hour !== 19) void setRemindHour(userId, hour) }
      else setMsg({ denied: 'Сповіщення заборонені в налаштуваннях телефона/браузера — дозволь їх для цього сайту й спробуй ще раз.', 'no-key': 'Сповіщення ще не налаштовані викладачем.', error: `Не вдалося увімкнути${lastPushError ? `: ${lastPushError}` : '. Спробуй ще раз пізніше.'}` }[r])
    }
    setBusy(false)
  }
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-bold">{L('Reminders', 'Сповіщення')} <span className="text-xs font-semibold text-muted" lang="uk">· на цьому пристрої</span></div>
        {support === 'ok' && on !== null && (
          <button onClick={() => void toggle()} disabled={busy} className={`relative h-8 w-14 rounded-full transition ${on ? 'bg-matcha' : 'bg-grey-300 dark:bg-ink-700'}`} aria-pressed={on} aria-label="Reminders">
            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
          </button>
        )}
      </div>
      {support === 'ios-install' && (
        <div className="text-sm" lang="uk">
          <p>На iPhone сповіщення працюють, коли SCIO додано на головний екран:</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>Відкрий сайт у Safari → кнопка «Поділитися» (квадрат зі стрілкою).</li>
            <li>«На початковий екран» → «Додати».</li>
            <li>Відкрий SCIO з іконки на екрані й увімкни тут сповіщення.</li>
          </ol>
        </div>
      )}
      {support === 'unsupported' && <p className="text-sm text-muted" lang="uk">Цей браузер не підтримує сповіщення. Спробуй Chrome або Safari з головного екрана.</p>}
      {support === 'ok' && (
        <p className="text-xs text-muted" lang="uk">
          {teacher
            ? 'Новий учень чекає підтвердження · учень позначив нотатку 🚩 · хтось 3 дні не займався · недільний підсумок тижня о 19:00.'
            : `Не більше одного нагадування на день, о ${hour}:00: 5 слів, серія днів, ігри. У понеділок о 9:00 — новий тиждень. І напередодні іспиту — щось приємне ✨`}
        </p>
      )}
      {support === 'ok' && on && !teacher && (
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Daily reminder at <span className="text-xs text-muted" lang="uk">· за часом Братислави</span></span>
          <select className="field !w-auto" value={hour} onChange={async (e) => { const h = Number(e.target.value); setHour(h); setMsg((await setRemindHour(userId, h)) ? `✓ Нагадування приходитимуть о ${h}:00` : 'Не вдалося зберегти — спробуй ще раз.') }}>
            {Array.from({ length: 18 }, (_, k) => k + 6).map((h) => <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>)}
          </select>
        </label>
      )}
      {on && <button className="btn btn-ghost self-start !min-h-10" onClick={async () => { setMsg('Надсилаю…'); const r = await sendTest(userId); setMsg(r.ok ? 'Тестове сповіщення надіслано ✓' : `Не вдалося надіслати тест: ${r.reason}`) }}>{L('Send a test', 'Надіслати тест')}</button>}
      {msg && <p className="text-xs font-semibold" lang="uk">{msg}</p>}
    </Card>
  )
}

/** One-time setup for the teacher: a key pair made in this browser. The private key goes only into Supabase secrets. */
function PushKeys() {
  const [have, setHave] = useState<boolean | null>(null)
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null)
  const [saved, setSaved] = useState(false)
  useEffect(() => { void vapidPublic().then((k) => setHave(!!k)) }, [])
  const make = async () => {
    if (have && !confirm('Нові ключі вимкнуть сповіщення на всіх пристроях, доки учні не увімкнуть їх знову. Продовжити?')) return
    const k = await generateVapid()
    setKeys(k)
    setSaved(await saveVapidPublic(k.publicKey))
  }
  const copy = (t: string) => void navigator.clipboard?.writeText(t)
  return (
    <Card tone="line" className="flex flex-col gap-3">
      <div className="text-sm font-bold">Ключі сповіщень <span className="text-xs font-semibold text-muted">· налаштування один раз</span></div>
      {have === true && !keys && <p className="text-sm text-muted">✓ Ключі вже створено. Перестворювати не потрібно.</p>}
      {(have === false || keys) && (
        <p className="text-sm text-muted">Ключі створюються прямо в цьому браузері. Публічний збережеться в застосунку сам, а обидва треба вставити в Supabase → Edge Functions → Secrets (інструкція: docs/push-setup.md).</p>
      )}
      {keys && (
        <div className="flex flex-col gap-2 text-xs">
          {[['VAPID_PUBLIC_KEY', keys.publicKey], ['VAPID_PRIVATE_KEY', keys.privateKey]].map(([n, v]) => (
            <div key={n} className="rounded-xl border border-line p-2">
              <div className="flex items-center justify-between gap-2"><b>{n}</b><button className="rounded-full border border-line px-2 py-0.5 font-bold" onClick={() => copy(v)}>Copy</button></div>
              <div className="mt-1 break-all font-mono text-muted">{v}</div>
            </div>
          ))}
          <p className={saved ? 'font-bold text-[#5d6b16] dark:text-matcha' : 'font-bold text-accent'}>{saved ? '✓ Публічний ключ збережено в застосунку.' : 'Публічний ключ не зберігся — чи виконано SQL 006?'}</p>
          <p className="font-bold">Приватний ключ нікому не пересилай і не вставляй у чат — лише в Supabase Secrets.</p>
        </div>
      )}
      <button className="btn btn-dark self-start !min-h-10" onClick={() => void make()}>{have ? 'Створити нові ключі' : 'Створити ключі'}</button>
    </Card>
  )
}
