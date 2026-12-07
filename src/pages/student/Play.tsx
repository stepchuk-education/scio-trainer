import { PageHead, Tile, Ua } from '../../ui/kit'
import { useSession } from '../../app/session'
import { useAccess, useGames, useToday } from '../../lib/hooks'
import { WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { FAMILIES } from './train/Builder'
import { opensOn } from '../../lib/access'
import { fmtUa } from '../../lib/dates'

export default function Play() {
  const { profile } = useSession()
  const games = useGames(profile!.id)
  const today = useToday()
  const best = (g: string) => Math.max(0, ...games.filter((x) => x.game === g).map((x) => x.score))
  const playedToday = games.filter((g) => g.day === today).length
  // pulse only once there is a history: a game never opened while others are played often
  const plays = (g: string) => games.filter((x) => x.game === g).length
  const ALL = ['match', 'speed', 'type', 'sorter', 'builder']
  const most = Math.max(0, ...ALL.map(plays))
  const ignored = new Set(games.length >= 6 && most >= 3 ? ALL.filter((g) => plays(g) === 0).slice(0, 2) : [])
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  // the newest open word-formation topic that has a builder
  const group = (Object.keys(WF_GROUPS) as WfGroup[]).filter((g) => FAMILIES[g] && acc.isOpen(WF_GROUPS[g].week)).sort((a, b) => WF_GROUPS[b].week - WF_GROUPS[a].week)[0] ?? 'noun'
  return (
    <div>
      <PageHead eyebrow="2–5 хвилин" title={<>Ігри<span className="text-orange">.</span></>} ua="Короткі ігри зі словами, які ти вже бачила. Ідеально для телефона." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Tile to="/play/match" tone="orange" attention={ignored.has('match')} title="Пари" ua="Пари слово–переклад на час" meta={best('match') ? `Рекорд: ${best('match')} балів` : '6 пар × 3 раунди'} />
        <Tile to="/play/speed" tone="ink" attention={ignored.has('speed')} title="Швидкий раунд" ua="60 секунд — скільки встигнеш" meta={best('speed') ? `Рекорд: ${best('speed')} правильних` : '60 секунд'} />
        <Tile to="/play/type" tone="matcha" attention={ignored.has('type')} title="Напиши слово" ua="Впиши англійське слово за перекладом" meta={best('type') ? `Рекорд: ${best('type')}/10` : '10 слів · як у 53–60'} />
        {acc.isOpen(2) ? (
          <Tile to="/train/sorter" tone="grey" attention={ignored.has('sorter')} title="Сортер суфіксів" ua="Іменник, прикметник, дієслово чи прислівник? Визнач за суфіксом" meta={best('sorter') ? `Рекорд: ${best('sorter')}` : 'Словотвір · частини мови'} />
        ) : (
          <div className="relative" aria-disabled>
            <div className="pointer-events-none select-none opacity-60 blur-[3px]">
              <Tile to="/train/sorter" tone="grey" attention={ignored.has('sorter')} title="Сортер суфіксів" ua="Іменник, прикметник, дієслово чи прислівник? Визнач за суфіксом" meta={best('sorter') ? `Рекорд: ${best('sorter')}` : 'Словотвір · частини мови'} />
            </div>
            <div className="absolute inset-0 grid place-items-center">
              <div className="rounded-2xl bg-fg px-4 py-2 text-center text-bg shadow-lg"><div className="text-sm font-bold">🔒 Відкриється {fmtUa(opensOn(2, acc.attempt2) ?? '')}</div><div className="text-xs opacity-70" lang="uk">за програмою</div></div>
            </div>
          </div>
        )}
        <Tile to={`/train/builder?group=${group}`} tone="card" attention={ignored.has('builder')} title="Конструктор слів" ua="Корінь + суфікс або префікс: збери слово за секунди" meta={best('builder') ? `Рекорд: ${best('builder')}` : `Словотвір · ${WF_GROUPS[group].ua}`} />
      </div>
      <p className="mt-6 text-sm"><Ua>Слова для ігор беруться з наборів, які вже відкриті. Конструктор слів бере тему словотвору, що відкрита найпізніше. Сортер суфіксів — 16 слів: визнач частину мови за суфіксом.</Ua></p>
      {playedToday > 0 && <p className="mt-2 text-sm font-bold">Сьогодні ігор: {playedToday} ✓</p>}
    </div>
  )
}
