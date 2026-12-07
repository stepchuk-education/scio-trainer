import { useState } from 'react'
import { useSession } from '../../app/session'

/** A new account waits until the teacher approves it; a blocked one is told who to contact. */
export default function Pending() {
  const { profile, refreshProfile, signOut } = useSession()
  const [checking, setChecking] = useState(false)
  const blocked = profile?.status === 'blocked'
  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-lg flex-col justify-center px-5 py-10">
      <div className="eyebrow">SCIO · by ABROAD</div>
      <h1 className="h-display mt-2 text-4xl md:text-5xl">{blocked ? <>Немає доступу<span className="text-orange">.</span></> : <>Майже готово<span className="text-orange">.</span></>}</h1>
      {blocked ? (
        <p className="mt-4 text-sm" lang="uk">Доступ до платформи для цього акаунта закрито. Якщо це помилка — напиши своєму викладачеві в школі ABROAD.</p>
      ) : (
        <>
          <p className="mt-4 font-semibold" lang="uk">Дякуємо! Твій акаунт чекає підтвердження викладача.</p>
          <p className="mt-2 text-sm text-muted" lang="uk">Платформа доступна учням школи ABROAD. Щойно викладач підтвердить акаунт, тут відкриються твій план і всі завдання. Зазвичай це займає до доби.</p>
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {!blocked && <button className="btn btn-primary" disabled={checking} onClick={async () => { setChecking(true); await refreshProfile(); setTimeout(() => setChecking(false), 800) }}>{checking ? 'Перевіряю…' : 'Перевірити ще раз'}</button>}
        <button className="btn btn-ghost" onClick={() => void signOut()}>Вийти</button>
      </div>
      {profile?.email && <p className="mt-6 text-xs text-muted">{profile.email}</p>}
    </div>
  )
}
