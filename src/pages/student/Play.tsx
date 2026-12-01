import { PageHead, Tile, Ua } from '../../ui/kit'
import { useSession } from '../../app/session'
import { useAccess, useGames, useToday } from '../../lib/hooks'
import { WF_GROUPS, type WfGroup } from '../../content/wordFormation'
import { FAMILIES } from './train/Builder'

export default function Play() {
  const { profile } = useSession()
  const games = useGames(profile!.id)
  const today = useToday()
  const best = (g: string) => Math.max(0, ...games.filter((x) => x.game === g).map((x) => x.score))
  const playedToday = games.filter((g) => g.day === today).length
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  // the newest open word-formation topic that has a builder
  const group = (Object.keys(WF_GROUPS) as WfGroup[]).filter((g) => FAMILIES[g] && acc.isOpen(WF_GROUPS[g].week)).sort((a, b) => WF_GROUPS[b].week - WF_GROUPS[a].week)[0] ?? 'noun'
  return (
    <div>
      <PageHead eyebrow="2–5 minutes" title={<>Play<span className="text-orange">.</span></>} ua="Короткі ігри зі словами, які ти вже бачила. Ідеально для телефона." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Tile to="/play/match" tone="orange" title="Match" ua="Пари слово–переклад на час" meta={best('match') ? `Best: ${best('match')} pts` : '6 pairs × 3 rounds'} />
        <Tile to="/play/speed" tone="ink" title="Speed round" ua="60 секунд — скільки встигнеш" meta={best('speed') ? `Best: ${best('speed')} correct` : '60 seconds'} />
        <Tile to="/play/type" tone="matcha" title="Type it" ua="Впиши англійське слово за перекладом" meta={best('type') ? `Best: ${best('type')}/10` : '10 words · like Q53–60'} />
        <Tile to="/train/sorter" tone="ink" title="Suffix sorter" ua="Іменник, прикметник, дієслово чи прислівник? Визнач за суфіксом" meta={best('sorter') ? `Best: ${best('sorter')}` : 'Word formation · parts of speech'} />
        <Tile to={`/train/builder?group=${group}`} tone="card" title="Word builder" ua="Корінь + суфікс або префікс: збери слово за секунди" meta={best('builder') ? `Best: ${best('builder')}` : `Word formation · ${WF_GROUPS[group].en}`} />
      </div>
      <p className="mt-6 text-sm"><Ua>Слова для ігор беруться з наборів, які вже відкриті. Word builder бере тему словотвору, що відкрита найпізніше. Suffix sorter — 16 слів: визнач частину мови за суфіксом.</Ua></p>
      {playedToday > 0 && <p className="mt-2 text-sm font-bold">{playedToday} game{playedToday > 1 ? 's' : ''} today ✓</p>}
    </div>
  )
}
