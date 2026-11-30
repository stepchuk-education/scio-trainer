import { PageHead, Tile, Ua } from '../../ui/kit'
import { useSession } from '../../app/session'
import { useGames, useToday } from '../../lib/hooks'

export default function Play() {
  const { profile } = useSession()
  const games = useGames(profile!.id)
  const today = useToday()
  const best = (g: string) => Math.max(0, ...games.filter((x) => x.game === g).map((x) => x.score))
  const playedToday = games.filter((g) => g.day === today).length
  return (
    <div>
      <PageHead eyebrow="2–5 minutes" title={<>Play<span className="text-orange">.</span></>} ua="Короткі ігри зі словами, які ти вже бачила. Ідеально для телефона." />
      <div className="grid gap-4 md:grid-cols-3">
        <Tile to="/play/match" tone="orange" title="Match" ua="Пари слово–переклад на час" meta={best('match') ? `Best: ${best('match')} pts` : '6 pairs × 3 rounds'} />
        <Tile to="/play/speed" tone="ink" title="Speed round" ua="60 секунд — скільки встигнеш" meta={best('speed') ? `Best: ${best('speed')} correct` : '60 seconds'} />
        <Tile to="/play/type" tone="matcha" title="Type it" ua="Впиши англійське слово за перекладом" meta={best('type') ? `Best: ${best('type')}/10` : '10 words · like Q53–60'} />
      </div>
      <p className="mt-6 text-sm"><Ua>Слова для ігор беруться з наборів, які вже відкриті. Ігри «Word in context», словотвір і граматика з'являться з наступним оновленням.</Ua></p>
      {playedToday > 0 && <p className="mt-2 text-sm font-bold">{playedToday} game{playedToday > 1 ? 's' : ''} today ✓</p>}
    </div>
  )
}
