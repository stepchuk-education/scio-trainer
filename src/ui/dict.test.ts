import { describe, it, expect } from 'vitest'
import { sentenceAround } from './DictCatcher'

describe('sentenceAround', () => {
  it('takes the sentence that holds the word', () => {
    expect(sentenceAround('The bridge was old. Engineers were reluctant to repair it. It closed.', 'reluctant'))
      .toBe('Engineers were reluctant to repair it.')
  })
  it('works at the start and end of the text', () => {
    expect(sentenceAround('Resilient kids recover fast', 'Resilient')).toBe('Resilient kids recover fast')
  })
  it('returns empty when the word is not in the text', () => {
    expect(sentenceAround('Nothing here.', 'absent')).toBe('')
  })
})
