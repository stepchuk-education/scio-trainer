import { SECRETS, type Secret } from '../content/secrets'
import { THEORY } from '../content/wfTheory'
import { WF_GROUPS } from '../content/wordFormation'
import { GRAMMAR } from '../content/grammar'
import { mcqByType } from './items'
import type { TheoryMark, TheoryStatus } from './types'

/** Every piece of theory in one list: strategy secrets, word-formation schemes, grammar rules. */
export interface TheoryTopic {
  id: string
  kind: 'secret' | 'wf' | 'grammar'
  week: number
  title: string
  ua: string
  to: string
  exam: 'en' | 'gap' | 'all'
}

export function secretWeek(s: Secret): number {
  if (s.week) return s.week
  const weeks = s.types.flatMap((t) => mcqByType(t).map((i) => i.week))
  return weeks.length ? Math.min(...weeks) : 1
}

let cache: TheoryTopic[] | null = null
export function theoryTopics(): TheoryTopic[] {
  if (cache) return cache
  cache = [
    ...SECRETS.map((s): TheoryTopic => ({ id: `secret:${s.id}`, kind: 'secret', week: secretWeek(s), title: s.title, ua: s.ua, to: `/train/secret/${s.id}`, exam: s.exam })),
    ...THEORY.map((t): TheoryTopic => ({ id: `wf:${t.group}`, kind: 'wf', week: WF_GROUPS[t.group].week, title: t.title, ua: `Словотвір: ${WF_GROUPS[t.group].ua}`, to: `/train/theory/${t.group}`, exam: 'en' })),
    ...GRAMMAR.map((g): TheoryTopic => ({ id: `gr:${g.id}`, kind: 'grammar', week: g.week, title: g.title, ua: `Граматика: ${g.ua}`, to: `/train/grammar/${g.id}`, exam: 'en' })),
  ].sort((a, b) => a.week - b.week)
  return cache
}

export const topicById = (id: string) => theoryTopics().find((t) => t.id === id)

export const STATUS_UI: Record<TheoryStatus, { en: string; ua: string; icon: string; cls: string }> = {
  got: { en: 'Got it', ua: 'Зрозуміла, запам’ятала', icon: '✓', cls: 'bg-matcha text-ink' },
  review: { en: 'Need to review', ua: 'Треба повторити', icon: '↻', cls: 'bg-orange text-ink' },
  lost: { en: 'Don’t get it', ua: 'Не розумію', icon: '?', cls: 'bg-orange-700 text-white' },
}

/** All secrets of the whole course: how many she has marked “Got it”. */
export function secretsTotal(marks: Map<string, TheoryMark>) {
  const all = theoryTopics().filter((t) => t.kind === 'secret')
  return { total: all.length, got: all.filter((t) => marks.get(t.id)?.status === 'got').length }
}

/** Summary over the topics open so far. */
export function theorySummary(marks: Map<string, TheoryMark> | TheoryMark[], isOpen: (week: number) => boolean) {
  const m = marks instanceof Map ? marks : new Map(marks.map((x) => [x.topic, x]))
  const open = theoryTopics().filter((t) => isOpen(t.week))
  const by = (f: (x?: TheoryMark) => boolean) => open.filter((t) => f(m.get(t.id)))
  return {
    open,
    read: by((x) => !!x && x.views > 0),
    unread: by((x) => !x || x.views === 0),
    got: by((x) => x?.status === 'got'),
    review: by((x) => x?.status === 'review'),
    lost: by((x) => x?.status === 'lost'),
    unmarked: by((x) => !!x && x.views > 0 && !x.status),
  }
}
