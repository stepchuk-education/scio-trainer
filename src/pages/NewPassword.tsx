import { useState } from 'react'
import { useSession } from '../app/session'

export default function NewPassword() {
  const { setNewPassword } = useSession()
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  return (
    <div className="safe-top mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="h-display text-5xl">New password<span className="text-orange">.</span></div>
      <form className="mt-6 flex flex-col gap-4" onSubmit={async (e) => {
        e.preventDefault()
        try { await setNewPassword(pw) } catch (x) { setErr((x as Error).message) }
      }}>
        <input className="field" type="password" autoComplete="new-password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="at least 8 characters" autoFocus />
        <button className="btn btn-primary">Save password</button>
      </form>
      {err && <p className="mt-4 text-sm font-bold text-orange-700">{err}</p>}
    </div>
  )
}
