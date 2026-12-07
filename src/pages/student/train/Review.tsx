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
  const mcq = growthPoints(reviewMcq(), attempts)
  return (
    <div className="mx-auto max-w-3xl">
      <BackLink fallback="/train" />
      <PageHead eyebrow="Spaced review" title={<>Робота над помилками<span className="text-orange">.</span></>} ua="Тут збираються завдання, де була помилка або пропуск. Правильна відповідь прибирає завдання зі списку." />
      {wf.length + mcq.length === 0 ? <Empty>Зараз немає помилок для повторення. Чудово!</Empty> : (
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
        </div>
      )}
    </div>
  )
}
