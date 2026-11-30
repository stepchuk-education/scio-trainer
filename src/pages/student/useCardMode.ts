import { useState } from 'react'
import type { CardMode } from '../../lib/types'

export function useCardMode(): [CardMode, (m: CardMode) => void] {
  const [m, set] = useState<CardMode>(() => (localStorage.getItem('scio.cardMode') as CardMode) || 'en_ua')
  return [m, (x) => { localStorage.setItem('scio.cardMode', x); set(x) }]
}
