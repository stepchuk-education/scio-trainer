import { describe, it, expect } from 'vitest'
import { diffWord } from './Explain'
const show = (b: string, t: string) => { const d = diffWord(b, t); return d.from.map((s) => (s.k === 'del' ? `[-${s.t}]` : s.t)).join('') + ' → ' + d.to.map((s) => (s.k === 'add' ? `[+${s.t}]` : s.t)).join('') }
describe('word diff', () => {
  it('shows dropped and added letters', () => {
    expect(show('EXPLAIN', 'explanation')).toBe('expla[-i]n → explan[+ation]')
    expect(show('PERMIT', 'permission')).toBe('permi[-t] → permi[+ssion]')
    expect(show('HAPPY', 'happiness')).toBe('happ[-y] → happ[+iness]')
    expect(show('EASE', 'uneasy')).toBe('eas[-e] → [+un]eas[+y]')
    expect(show('STRONG', 'strengthen')).toBe('str[-o]ng → str[+e]ng[+then]')
    expect(show('ASSESS', 'assessment')).toBe('assess → assess[+ment]')
    expect(show('ARGUE', 'argument')).toBe('argu[-e] → argu[+ment]')
    expect(show('MAINTAIN', 'maintenance')).toBe('maint[-ain] → maint[+enance]')
    expect(show('DEEP', 'depth')).toBe('de[-e]p → dep[+th]')
    expect(show('IDENTITY', 'identify')).toBe('identi[-ty] → identi[+fy]')
  })
})
