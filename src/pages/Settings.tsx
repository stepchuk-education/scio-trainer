import { useEffect, useState } from 'react'
import { useSession } from '../app/session'
import { getTheme, setTheme, type Theme } from '../app/theme'
import { useSettings, useSyncState } from '../lib/hooks'
import { saveSettings } from '../lib/repo'
import { syncNow } from '../lib/sync'
import { PageHead, Card, Ua } from '../ui/kit'

export default function Settings() {
  const { profile, cloud, signOut, updateName, setLocalRole } = useSession()
  const isT = profile!.role === 'teacher'
  const settings = useSettings(profile!.id)
  const sync = useSyncState()
  const [name, setName] = useState(profile!.name)
  const [a2, setA2] = useState(settings.attempt2)
  const [theme, setT] = useState<Theme>(getTheme())
  const [msg, setMsg] = useState('')
  useEffect(() => setA2(settings.attempt2), [settings.attempt2])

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
            <div className="text-sm font-bold">Exam dates</div>
            <div className="flex items-center justify-between text-sm"><span>Attempt 1</span><b>30 Jan 2027</b></div>
            <label className="flex items-center justify-between gap-3 text-sm"><span>Attempt 2 <Ua className="text-xs">· точну дату уточнимо</Ua></span>
              <input type="date" className="field !w-auto" value={a2} min="2027-01-31" onChange={(e) => setA2(e.target.value)} />
            </label>
            {a2 !== settings.attempt2 && <button className="btn btn-primary self-end" onClick={() => void saveSettings({ ...settings, attempt2: a2 })}>Save date</button>}
          </Card>
        )}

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
        <p className="text-xs text-muted">SCIO Trainer · ABROAD · v0.1</p>
      </div>
    </div>
  )
}
