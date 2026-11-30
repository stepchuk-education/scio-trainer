import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { grammarById } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType } from '../../../lib/items'
import { pickSet, growthPoints } from '../../../lib/practice'
import { typeById } from '../../../lib/taskTypes'
import type { ItemAttempt } from '../../../lib/types'
import WfTrainer from './WfTrainer'
import McqDrill from './McqDrill'

/** Freeze a practice set once attempts are loaded (so it doesn't reshuffle mid-session). */
function useFrozen<T>(build: (attempts: ItemAttempt[]) => T): T | null {
  const { profile } = useSession()
  const attempts = useAttempts(profile!.id)
  const [v, setV] = useState<T | null>(null)
  if (attempts && v === null) {
    const built = build(attempts)
    setV(built)
    return built
  }
  return v
}

export function WfRoute() {
  const [p] = useSearchParams()
  const group = (p.get('group') ?? 'noun') as WfGroup
  const set = useFrozen((a) => pickSet(WF_ITEMS.filter((w) => w.group === group), a, 8))
  if (!set) return null
  return <WfTrainer items={set} title={`Word formation · ${WF_GROUPS[group].en}`} />
}

export function GrammarPracticeRoute() {
  const { id = '' } = useParams()
  const topic = grammarById(id)
  const set = useFrozen((a) => (topic ? pickSet(topic.items, a, 10) : []))
  if (!set || !topic) return null
  return <McqDrill items={set} title={`Grammar · ${topic.title}`} context="grammar" strategy={false} backTo={`/train/grammar/${id}`} />
}

export function DrillRoute() {
  const { type = '' } = useParams()
  const t = typeById(type)
  const set = useFrozen((a) => pickSet(mcqByType(type), a, 8))
  if (!set) return null
  return <McqDrill items={set} title={t ? `${t.exam === 'gap' ? 'GAP' : 'English'} · ${t.en}` : type} context="drill" />
}

export function ReviewRoute() {
  const [p] = useSearchParams()
  const kind = p.get('kind') ?? 'mcq'
  const set = useFrozen((a) => (kind === 'wf' ? growthPoints(WF_ITEMS, a).slice(0, 10) : growthPoints(MCQ_ITEMS, a).slice(0, 10)))
  if (!set) return null
  if (kind === 'wf') return <WfTrainer items={set as typeof WF_ITEMS} title="Growth points · word formation" backTo="/train/review" context="review" />
  return <McqDrill items={set as typeof MCQ_ITEMS} title="Growth points" context="review" backTo="/train/review" />
}
