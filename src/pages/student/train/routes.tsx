import { useState } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useSession } from '../../../app/session'
import { useAttempts } from '../../../lib/hooks'
import { WF_ITEMS, WF_GROUPS, type WfGroup } from '../../../content/wordFormation'
import { grammarById } from '../../../content/grammar'
import { MCQ_ITEMS, mcqByType, mcqById, wfById, reviewMcq, reviewWf, statKey } from '../../../lib/items'
import { labelOf } from '../../../lib/insights'
import { useContentVersion } from '../../../lib/content'
import { pickSet, pickTextSet, growthPoints } from '../../../lib/practice'
import { typeById } from '../../../lib/taskTypes'
import type { ItemAttempt } from '../../../lib/types'
import WfTrainer from './WfTrainer'
import { Gate } from '../../../ui/Gate'
import { useAccess } from '../../../lib/hooks'
import McqDrill from './McqDrill'
import SetDrill from './SetDrill'
import { useSecretIntro } from '../../../ui/Secret'
import { secretsForType } from '../../../content/secrets'

const GENERAL = ['penalty', 'cross']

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
  const intro = useSecretIntro(['wf-strategy'])
  const set = useFrozen((a) => pickSet(WF_ITEMS.filter((w) => w.group === group), a, 8))
  if (!set) return null
  return <Gate week={WF_GROUPS[group].week}>{intro.node}<WfTrainer items={set} title={`Word formation · ${WF_GROUPS[group].en}`} /></Gate>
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
  const intro = useSecretIntro([...secretsForType(type).map((s) => s.id), ...GENERAL])
  const setKey = params.get('set')
  const wk = params.get('week')
  const all = mcqByType(type)
  const set = useFrozen((a) => {
    const open = all.filter((i) => acc.isOpen(i.week))
    if (setKey) return open.filter((i) => i.set === setKey)                                 // one exact text / recording
    if (wk) return pickSet(open.filter((i) => !i.set && i.week === Number(wk)), a, 8)       // the single tasks of one week
    const sets = open.filter((i) => i.set)
    const singles = open.filter((i) => !i.set)
    if (mode === 'short' || !sets.length) return pickSet(singles, a, type === 'en_listening' ? 6 : 8)
    return pickTextSet(sets, a)
  })
  if (!set) return null
  if (!set.length) {
    const scope = setKey ? all.filter((i) => i.set === setKey) : wk ? all.filter((i) => i.week === Number(wk)) : all
    return <Gate week={Math.min(...scope.map((i) => i.week), 99)}>{null}</Gate>
  }
  const name = t ? `${t.exam === 'gap' ? 'GAP' : 'English'} · ${t.en}` : type
  const label = set[0].passage?.title || set[0].audio?.title
  // a text / recording with several questions: all questions on one page, as on the test
  if (set[0].set && set.every((i) => i.set === set[0].set)) {
    return <>{intro.node}<SetDrill key={set[0].set} items={set} title={label ? `${name} · ${label}` : name} context="drill" headerExtra={intro.button} /></>
  }
  return <>{intro.node}<McqDrill items={set} title={set[0].set && set[0].passage?.title ? `${name} · ${set[0].passage.title}` : name} context="drill" headerExtra={intro.button} /></>
}

export function ReviewRoute() {
  const [p] = useSearchParams()
  const kind = p.get('kind') ?? 'mcq'
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  const setKey = p.get('set')
  const type = p.get('type')
  const n = Number(p.get('n')) || 10 // ?n=3: a short round (after the daily cards)
  const back = p.get('back') ?? '/pullup'
  const set = useFrozen((a) => (kind === 'wf' ? growthPoints(reviewWf().filter((i) => acc.isOpen(i.week)), a).slice(0, n)
    // one text / recording: its growth points all on one page, as on the test (questions visible from the start)
    : kind === 'set' ? growthPoints(reviewMcq().filter((i) => acc.isOpen(i.week) && i.set === setKey), a)
    : growthPoints(reviewMcq().filter((i) => acc.isOpen(i.week) && !i.set && (!type || statKey(i.id) === type || (type === 'grammar' && statKey(i.id).startsWith('grammar')))), a).slice(0, 10)))
  if (!set) return null
  if (kind === 'wf') return <WfTrainer items={set as typeof WF_ITEMS} title="Підтягнути · word formation" backTo={back} context="review" />
  if (kind === 'set') {
    const items = set as typeof MCQ_ITEMS
    if (!items.length) return <Navigate to="/pullup" replace />
    const label = items[0].passage?.title || items[0].audio?.title
    return <SetDrill key={setKey} items={items} title={`Підтягнути${label ? ` · ${label}` : ''}`} context="review" backTo="/pullup" />
  }
  if (!set.length) return <Navigate to="/pullup" replace />
  return <McqDrill items={set as typeof MCQ_ITEMS} title={`Підтягнути${type ? ` · ${labelOf(type)}` : ''}`} context="review" backTo="/pullup" />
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

/** Strategy-type items open for the student (no grammar), optionally without long sets / audio. */
function useStrategyPool(singlesOnly: boolean) {
  const { profile } = useSession()
  const acc = useAccess(profile!.id, profile!.role === 'teacher')
  return (all: typeof MCQ_ITEMS) => all.filter((i) => i.type !== 'grammar' && acc.isOpen(i.week) && (!singlesOnly || (!i.set && !i.audio)))
}

/** Bet or pass: 10 tasks, the SCIO score is shown live. */
export function BetRoute() {
  const pool = useStrategyPool(true)
  const intro = useSecretIntro(GENERAL)
  const set = useFrozen((a) => pickSet(pool(MCQ_ITEMS), a, 10))
  if (!set) return null
  return <>{intro.node}<McqDrill items={set} title="Bet or pass" context="bet" liveScore headerExtra={intro.button} /></>
}

/** Clock challenge: 10 tasks in 12 minutes. */
export function ClockRoute() {
  const pool = useStrategyPool(true)
  const intro = useSecretIntro(['time', ...GENERAL])
  const set = useFrozen((a) => pickSet(pool(MCQ_ITEMS), a, 10))
  if (!set) return null
  return <Gate week={2}>{intro.node}<McqDrill items={set} title="Clock challenge · 10 in 12 minutes" context="clock" seconds={12 * 60} headerExtra={intro.button} /></Gate>
}

/** Daily mix: 10 tasks from the task types with the lowest accuracy (and types not tried yet). */
export function MixRoute() {
  const pool = useStrategyPool(true)
  const set = useFrozen((a) => {
    const open = pool(MCQ_ITEMS)
    const stats = new Map<string, { c: number; n: number }>()
    for (const x of a) {
      const m = mcqById(x.item_id)
      if (!m || m.type === 'grammar' || x.skipped) continue
      const s = stats.get(m.type) ?? { c: 0, n: 0 }
      s.n++; if (x.correct) s.c++
      stats.set(m.type, s)
    }
    const types = [...new Set(open.map((i) => i.type))]
    const score = (t: string) => { const s = stats.get(t); return !s || s.n < 3 ? 0.5 : s.c / s.n }
    const weakest = types.sort((p, q) => score(p) - score(q)).slice(0, 4)
    const out: typeof open = []
    for (let k = 0; out.length < 10 && k < 10; k++) {
      const t = weakest[k % weakest.length]
      const next = pickSet(open.filter((i) => i.type === t && !out.includes(i)), a, 1)
      if (next[0]) out.push(next[0])
    }
    return out
  })
  if (!set) return null
  return <Gate week={2}><McqDrill items={set} title="Daily mix · your growth areas" context="mix" /></Gate>
}
