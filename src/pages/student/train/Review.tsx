import { Link } from 'react-router-dom'
import { BackLink } from '../../../ui/Back'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { WF_ITEMS } from '../../../content/wordFormation'
import { MCQ_ITEMS, reviewMcq, reviewWf } from '../../../lib/items'
import { growthPoints } from '../../../lib/practice'
import { Card, Empty, PageHead } from '../../../ui/kit'

export default function Review() {
  const { profile } = useSession()
  const attempts = useAttempts(profile!.id) ?? []
  const wf = growthPoints(reviewWf(), attempts)
  const all = growthPoints(reviewMcq(), attempts)
  const mcq = all.filter((i) => !i.set)
  // texts and recordings: one entry per text, all its questions open at once
  const sets = [...all.filter((i) => i.set).reduce((m, i) => m.set(i.set!, [...(m.get(i.set!) ?? []), i]), new Map<string, typeof all>()).entries()]
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink fallback="/train" />
      <PageHead eyebrow="Spaced review" title={<>Growth points<span className="text-orange">.</span></>} ua="Тут збираються завдання, де була помилка або пропуск. Правильна відповідь прибирає завдання зі списку." />
      {wf.length + all.length === 0 ? <Empty>Зараз немає помилок для повторення. Чудово!</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {wf.length > 0 && (
            <Card tone="orange" className="flex flex-col gap-3">
              <div className="h-title text-2xl">Word formation · {wf.length}</div>
              <div className="text-sm font-semibold">{wf.slice(0, 6).map((w) => w.base.toLowerCase()).join(', ')}{wf.length > 6 ? '…' : ''}</div>
              <Link to="/train/review/go?kind=wf" className="btn btn-dark self-start">Review {Math.min(10, wf.length)}</Link>
            </Card>
          )}
          {mcq.length > 0 && (
            <Card tone="orange" className="flex flex-col gap-3">
              <div className="h-title text-2xl">Grammar & tasks · {mcq.length}</div>
              <div className="text-sm font-semibold" lang="uk">Граматика і завдання GAP / English</div>
              <Link to="/train/review/go?kind=mcq" className="btn btn-dark self-start">Review {Math.min(10, mcq.length)}</Link>
            </Card>
          )}
          {sets.map(([key, items]) => {
            const it = items[0]
            const listen = !!it.audio
            return (
              <Card key={key} tone="orange" className="flex flex-col gap-3">
                <div className="h-title text-2xl">{listen ? '🎧 Listening' : '📖 Reading'} · {items.length}</div>
                <div className="text-sm font-semibold">{it.audio?.title || it.passage?.title || ''}</div>
                <Link to={`/train/review/go?kind=set&set=${encodeURIComponent(key)}`} className="btn btn-dark self-start">{items.length === 1 ? 'Fix 1 question' : `Fix ${items.length} questions`}</Link>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
