import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Ua } from '../ui/kit'

type Mode = 'signin' | 'signup' | 'reset'

export default function Login() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr(''); setInfo('')
    const em = email.trim()
    try {
      if (mode === 'signin') {
        const { error } = await supabase!.auth.signInWithPassword({ email: em, password })
        if (error) setErr(error.message.includes('Invalid') ? 'Wrong email or password.' : error.message)
      } else if (mode === 'signup') {
        const { data, error } = await supabase!.auth.signUp({ email: em, password })
        if (error) setErr(error.message.includes('registered') ? 'This email already has an account — sign in instead.' : error.message)
        else if (!data.session) setInfo('Check your email to confirm the account, then sign in.')
      } else {
        const { error } = await supabase!.auth.resetPasswordForEmail(em, { redirectTo: window.location.origin })
        if (error) setErr(error.message)
        else setInfo('We sent a link to reset your password. Open it, then set a new password.')
      }
    } finally { setBusy(false) }
  }

  const go = (m: Mode) => { setMode(m); setErr(''); setInfo('') }

  return (
    <div className="safe-top mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="h-display text-6xl">SCIO<span className="text-orange">.</span></div>
      <div className="eyebrow mt-2">English + GAP trainer · by ABROAD</div>
      <div className="rule my-8" />

      {mode !== 'reset' && (
        <div className="mb-6 inline-flex self-start rounded-full border border-line p-1 text-sm font-bold">
          <button onClick={() => go('signin')} className={`rounded-full px-4 py-1.5 ${mode === 'signin' ? 'bg-fg text-bg' : ''}`}>Sign in</button>
          <button onClick={() => go('signup')} className={`rounded-full px-4 py-1.5 ${mode === 'signup' ? 'bg-fg text-bg' : ''}`}>Create account</button>
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">Email</span>
          <input className="field" type="email" required autoComplete="email" inputMode="email" autoCapitalize="off"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
        </label>
        {mode !== 'reset' && (
          <label className="flex flex-col gap-1.5"><span className="text-sm font-bold">Password</span>
            <input className="field" type="password" required minLength={mode === 'signup' ? 8 : 1}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? 'at least 8 characters' : ''} />
          </label>
        )}
        <button className="btn btn-primary !min-h-12" disabled={busy}>
          {busy ? '…' : mode === 'signin' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
        </button>
      </form>

      <div className="mt-4 text-sm">
        {mode === 'signin' && <button className="font-bold underline" onClick={() => go('reset')}>Forgot password?</button>}
        {mode === 'reset' && <button className="font-bold underline" onClick={() => go('signin')}>← Back to sign in</button>}
      </div>

      {mode === 'signup' && <p className="mt-4 text-sm"><Ua>Перший раз? Створи акаунт зі своїм email і паролем. Потрібні лише email та ім'я.</Ua></p>}
      {mode === 'signin' && <p className="mt-4 text-sm"><Ua>На iPhone входь уже з іконки на головному екрані.</Ua></p>}
      {err && <p className="mt-4 text-sm font-bold text-orange-700">{err}</p>}
      {info && <p className="mt-4 rounded-2xl bg-matcha-100 p-3 text-sm font-bold text-ink">{info}</p>}
    </div>
  )
}
