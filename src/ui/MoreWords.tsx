import { Link, useNavigate } from 'react-router-dom'
import { addExtra, EXTRA_STEP } from '../lib/dailyWords'
import { useAccess, useAllWords, useProgressMap, useSettings } from '../lib/hooks'
import { useSession } from '../app/session'
import { unlockedPacks } from '../lib/queue'
import { currentWeek } from '../lib/program'

/** After today's portion: “+5 more” (at most twice a day), then “that's all for today”.
    If the open packs have no new words left, “+5” takes words from the SCIO dictionary instead. */
export default function MoreWords({ sid, day, canAddMore, dark = false }: { sid: string; day: string; canAddMore: boolean; dark?: boolean }) {
  const nav = useNavigate()
  const { profile } = useSession()
  const words = useAllWords(sid)
  const map = useProgressMap(sid)
  const settings = useSettings(sid)
  const access = useAccess(sid, profile?.role === 'teacher')
  const open = new Set(unlockedPacks(currentWeek(day, settings.attempt2)?.n ?? null, access.isOpen))
  const packLeft = words.some((w) => typeof w.pack === 'number' && open.has(w.pack) && (map.get(w.id)?.status ?? 'new') === 'new')
  if (canAddMore && !packLeft) {
    return (
      <div className="flex flex-col gap-1" lang="uk">
        <Link to="/study?set=scio" className={`btn ${dark ? 'btn-dark' : 'btn-primary'} self-start`}>+5 слів зі словника SCIO</Link>
        <span className="text-xs font-semibold opacity-80">Набір цього тижня вже пройдено — далі слова на тему тижня зі словника.</span>
      </div>
    )
  }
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
