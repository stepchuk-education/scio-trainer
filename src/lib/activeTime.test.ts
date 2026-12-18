import { describe, expect, it } from 'vitest'
import { kindOf } from './activeTime'
import { timeSplit } from './timeSplit'

describe('active time', () => {
  it('counts only learning pages, by kind', () => {
    expect(kindOf('/study')).toBe('words')
    expect(kindOf('/play/snow')).toBe('games')
    expect(kindOf('/train/secret/time')).toBe('theory')
    expect(kindOf('/train/grammar/passive')).toBe('theory')
    expect(kindOf('/train/grammar/passive/practice')).toBe('tasks')
    expect(kindOf('/train/drill/en_listening')).toBe('tasks')
    expect(kindOf('/')).toBeNull()
    expect(kindOf('/train/c/uoe')).toBeNull()
    expect(kindOf('/settings')).toBeNull()
  })
  it('a measured day uses the measured minutes (the larger of measured and the old estimate)', () => {
    const mark = (topic: string, seconds: number) => ({ topic, seconds, last_seen: '2026-12-19T10:00:00Z' })
    const t = timeSplit({ attempts: [], workout: [], logs: [], games: [], marks: [mark('~t:2026-12-19:tasks', 1800), mark('~t:2026-12-19:words', 300)] } as never, '2026-12-19', '2026-12-19')
    expect(Math.round(t.total)).toBe(35)
    expect(Math.round(t.words.min)).toBe(5)
  })
})
