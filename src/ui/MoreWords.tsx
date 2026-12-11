import { Link, useNavigate } from 'react-router-dom'
import { addExtra, EXTRA_STEP } from '../lib/dailyWords'

/** After today's portion: “+5 more” (at most twice a day), then “that's all for today”. */
export default function MoreWords({ sid, day, canAddMore, dark = false }: { sid: string; day: string; canAddMore: boolean; dark?: boolean }) {
  const nav = useNavigate()
  if (!canAddMore) {
    return (
      <div className="flex flex-col gap-2" lang="uk">
        <p className="text-sm font-semibold">Слова з наборів на сьогодні все: нові — завтра. Повторювати вивчене можна скільки завгодно.</p>
        <Link to="/study?set=scio" className={`btn ${dark ? 'btn-dark' : 'btn-primary'} self-start`}>Хочеш ще? 5 слів зі словника SCIO →</Link>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1">
      <button className={`btn ${dark ? 'btn-dark' : 'btn-primary'} self-start`} onClick={() => { const n = addExtra(sid, day); nav(`/study?set=today&r=${day}-${n}`) }}>+{EXTRA_STEP} more words</button>
      <span className="text-xs font-semibold opacity-80" lang="uk">Якщо знаєш, що наступні дні будуть зайняті — візьми ще {EXTRA_STEP}.</span>
      <Link to="/study?set=scio" className="mt-1 text-sm font-bold underline" lang="uk">або 5 слів зі словника SCIO →</Link>
    </div>
  )
}
