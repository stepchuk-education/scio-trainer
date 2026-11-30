export type Exam = 'en' | 'gap'

export interface TaskType {
  id: string
  exam: Exam
  range: [number, number]
  en: string
  ua: string
  /** answers here are never penalised */
  noPenalty?: boolean
  /** scored only if both parts correct (syn + ant) */
  pair?: boolean
}

export const TASK_TYPES: TaskType[] = [
  { id: 'en_listening', exam: 'en', range: [1, 12], en: 'Listening', ua: 'Аудіювання 1–12' },
  { id: 'en_long_text', exam: 'en', range: [13, 23], en: 'Long text', ua: 'Довгий текст 13–23' },
  { id: 'en_short_texts', exam: 'en', range: [24, 27], en: 'Short texts', ua: 'Короткі тексти 24–27' },
  { id: 'en_gap_text', exam: 'en', range: [28, 43], en: 'Gap text', ua: 'Текст із пропусками 28–43' },
  { id: 'en_sentence_gap', exam: 'en', range: [44, 52], en: 'Sentence gap', ua: 'Пропуск у реченні 44–52' },
  { id: 'en_word_formation', exam: 'en', range: [53, 60], en: 'Word formation', ua: 'Словотвір 53–60', noPenalty: true },

  { id: 'gap_sentence_completion', exam: 'gap', range: [1, 3], en: 'Sentence completion', ua: 'Пропуски в реченні' },
  { id: 'gap_analogies', exam: 'gap', range: [4, 6], en: 'Analogies', ua: 'Аналогії' },
  { id: 'gap_syn_ant', exam: 'gap', range: [7, 9], en: 'Synonym + antonym', ua: 'Синонім + антонім', pair: true },
  { id: 'gap_odd_part', exam: 'gap', range: [10, 14], en: 'Odd part of text', ua: 'Зайва частина тексту' },
  { id: 'gap_short_texts', exam: 'gap', range: [15, 20], en: 'Short texts', ua: 'Короткі тексти' },
  { id: 'gap_long_text', exam: 'gap', range: [21, 26], en: 'Long text', ua: 'Довгий текст' },
  { id: 'gap_graphs', exam: 'gap', range: [27, 32], en: 'Graphs & tables', ua: 'Графіки' },
  { id: 'gap_compare', exam: 'gap', range: [33, 38], en: 'Comparing values', ua: 'Порівняння величин' },
  { id: 'gap_sufficiency', exam: 'gap', range: [39, 40], en: 'Enough info?', ua: 'Достатньо даних?' },
  { id: 'gap_maths', exam: 'gap', range: [41, 45], en: 'Maths', ua: 'Математика' },
  { id: 'gap_word_problems', exam: 'gap', range: [46, 48], en: 'Word problems', ua: 'Текстові задачі' },
  { id: 'gap_logic', exam: 'gap', range: [49, 54], en: 'Logic puzzles', ua: 'Логічні задачі' },
]

export const EXAM_META: Record<Exam, { en: string; ua: string; items: number; minutes: number }> = {
  en: { en: 'English', ua: 'Англійська', items: 60, minutes: 60 },
  gap: { en: 'GAP', ua: 'GAP', items: 54, minutes: 80 },
}

export const typeById = (id: string) => TASK_TYPES.find((t) => t.id === id)
