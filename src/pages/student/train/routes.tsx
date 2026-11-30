import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { grammarById } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType, mcqById, wfById } from '../../../lib/items'
import { useContentVersion } from '../../../lib/content'
import { pickSet, pickTextSet, growthPoints } from '../../../lib/practice'
import { typeById } from '../../../lib/taskTypes'
import type { ItemAttempt } from '../../../lib/types'
import WfTrainer from './WfTrainer'
import { Gate } from '../../../ui/Gate'
import { useAccess } from '../../../lib/hooks'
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
  return <Gate week={WF_GROUPS[group].week}><WfTrainer items={set} title={`Word formation · ${WF_GROUPS[group].en}`} /></Gate>
}

export function GrammarPracticeRoute() {
  const { id = '' } = useParams()
  const topic = grammarById(id)
  const set = useFrozen((a) => (topic ? pickSet(topic.items, a, 10) : []))
  if (!set || !topic) return null
  return <Gate week={topic.week}><McqDrill items={set} title={`Grammar · ${topic.title}`} context="grammar" strategy={false} backTo={`/train/grammar/${id}`} /></Gate>
}

export function DrillRoute() {
  const { type = '' } = useParams()
  const [params] = useSearchParams()
  const mode = params.get('mode')
  const t = typeById(type)
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const set = useFrozen((a) => {
    const open = mcqByType(type).filter((i) => acc.isOpen(i.week))
    const sets = open.filter((i) => i.set)
    const singles = open.filter((i) => !i.set)
    if (mode === 'short' || !sets.length) return pickSet(singles, a, type === 'en_listening' ? 6 : 8)
    return pickTextSet(sets, a)
  })
  if (!set) return null
  if (!set.length) return <Gate week={Math.min(...mcqByType(type).map((i) => i.week))}>{null}</Gate>
  const name = t ? `${t.exam === 'gap' ? 'GAP' : 'English'} · ${t.en}` : type
  return <McqDrill items={set} title={set[0].set && set[0].passage?.title ? `${name} · ${set[0].passage.title}` : name} context="drill" />
}

export function ReviewRoute() {
  const [p] = useSearchParams()
  const kind = p.get('kind') ?? 'mcq'
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const set = useFrozen((a) => (kind === 'wf' ? growthPoints(WF_ITEMS.filter((i) => acc.isOpen(i.week)), a).slice(0, 10) : growthPoints(MCQ_ITEMS.filter((i) => acc.isOpen(i.week)), a).slice(0, 10)))
  if (!set) return null
  if (kind === 'wf') return <WfTrainer items={set as typeof WF_ITEMS} title="Growth points · word formation" backTo="/train/review" context="review" />
  return <McqDrill items={set as typeof MCQ_ITEMS} title="Growth points" context="review" backTo="/train/review" />
}

/** Preview one item (used by the teacher's content editor). */
export function ItemRoute() {
  const { id = '' } = useParams()
  useContentVersion()
  const wf = wfById(id)
  const m = mcqById(id)
  if (wf) return <WfTrainer items={[wf]} title={`Перегляд · ${id}`} backTo="/content" />
  if (m) return <McqDrill items={[m]} title={`Перегляд · ${id}`} context="drill" strategy={m.type !== 'grammar'} backTo="/content" />
  return <p className="py-10 text-center">Завдання не знайдено. <a className="underline" href="/content">До контенту</a></p>
}

/** Week 8: personal top-10 — the grammar items she got wrong most often. */
export function Top10Route() {
  const set = useFrozen((a) => {
    const wrong = new Map<string, number>()
    for (const x of a) if (!x.correct && x.item_id.startsWith('g-')) wrong.set(x.item_id, (wrong.get(x.item_id) ?? 0) + 1)
    return [...wrong.entries()].sort((p, q) => q[1] - p[1]).map(([id]) => mcqById(id)).filter((m): m is NonNullable<typeof m> => !!m).slice(0, 10)
  })
  if (!set) return null
  return <Gate week={8}><McqDrill items={set} title="My top-10 growth points" context="review" strategy={false} /></Gate>
}

/** Week 8: a full 53–60 set — 8 gaps from all open weeks in 5 minutes. */
export function WfExamRoute() {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const set = useFrozen((a) => pickSet(WF_ITEMS.filter((w) => acc.isOpen(w.week)), a, 8))
  if (!set) return null
  return <Gate week={8}><WfTrainer items={set} title="53–60 · 8 gaps in 5 minutes" seconds={300} /></Gate>
}
