import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Ua } from '../ui/kit'

export default function Login() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    setBusy(false)
    if (error) setErr(error.message)
    else setStep('code')
  }

  const verify = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true); setErr('')
    const { error } = await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setErr('That code didn’t work. Check the latest email or request a new one.')
  }

  return (
    <div className="safe-top mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="h-display text-6xl">SCIO<span className="text-orange">.</span></div>
      <div className="eyebrow mt-2">English + GAP trainer · by ABROAD</div>

      <div className="rule my-8" />

      {step === 'email' ? (
        <form onSubmit={send} className="flex flex-col gap-4">
          <label className="text-sm font-bold">Your email</label>
          <input className="field" type="email" required autoComplete="email" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send me a code'}</button>
          <p className="text-sm"><Ua>Ми надішлемо код на пошту. Пароль не потрібен.</Ua></p>
        </form>
      ) : (
        <form onSubmit={verify} className="flex flex-col gap-4">
          <label className="text-sm font-bold">Code from the email</label>
          <input className="field text-center text-3xl tracking-[0.4em]" inputMode="numeric" autoComplete="one-time-code"
            maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
          <button className="btn btn-primary" disabled={busy || code.length < 6}>{busy ? 'Checking…' : 'Sign in'}</button>
          <button type="button" className="text-sm font-bold underline" onClick={() => { setStep('email'); setCode('') }}>Use another email</button>
          <p className="text-sm"><Ua>Лист прийшов на {email}. Перевірте «Спам», якщо його немає.</Ua></p>
        </form>
      )}
      {err && <p className="mt-4 text-sm font-bold text-orange-700">{err}</p>}
    </div>
  )
}
