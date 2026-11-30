import { useState } from 'react'
import { useSession } from '../app/session'
import { Ua } from '../ui/kit'

export default function NameGate() {
  const { updateName, cloud } = useSession()
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  return (
    <div className="safe-top mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="h-display text-5xl">Hi there<span className="text-orange">.</span></div>
      <p className="mt-3 text-lg font-semibold">What should we call you?</p>
      <p className="text-sm"><Ua>Лише ім'я, більше нічого не потрібно.</Ua></p>
      <form className="mt-6 flex flex-col gap-4" onSubmit={async (e) => {
        e.preventDefault()
        try { await updateName(name.trim()) } catch (x) { setErr(String((x as Error).message)) }
      }}>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="Name" maxLength={40} />
        <button className="btn btn-primary" disabled={!name.trim()}>Continue</button>
      </form>
      {!cloud && <p className="mt-6 text-xs"><Ua>Локальний режим: дані зберігаються лише на цьому пристрої, поки не підключено Supabase.</Ua></p>}
      {err && <p className="mt-4 text-sm font-bold text-orange-700">{err}</p>}
    </div>
  )
}
