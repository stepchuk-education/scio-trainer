/**
 * Official SCIO tests — the ones scio.sk offers for Slovakia: English NSZ with the official recording for Listening, and the GAP test.
 * Linked, not copied: the PDF and the audio stay on download.scio.cz.
 * Other official PDFs have no recording, so Listening is trained in the app (the in-app mock tests have it).
 * `week` = the programme week whose checkpoint this test suits; from week 9 on, every one not done yet is suggested.
 */
export interface OfficialTest { id: string; exam: 'en' | 'gap'; title: string; url: string; week: number; note?: string; info?: string; /** official recording for Listening (Q1–12) */ audio?: string }

export const OFFICIAL_TESTS: OfficialTest[] = [
  { exam: 'en', id: 'AJ_NSZ_2025_2026_T5', title: 'SCIO English · March 2026', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T5.pdf', audio: 'https://download.scio.cz/testy-T56/AJ_2025_2026_T5.mp3', week: 4, info: 'Справжній тест SCIO: 60 завдань, 60 хв, з офіційним аудіо.' },
  { exam: 'en', id: 'AJ_NSZ_2025_2026_T6_6', title: 'SCIO English · April 2026', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T6_6.pdf', audio: 'https://download.scio.cz/testy-T56/AJ_2025_2026_T6.mp3', week: 6, info: 'Справжній тест SCIO: 60 завдань, 60 хв, з офіційним аудіо.' },
  { exam: 'gap', id: 'GAP-T5-2024', title: 'SCIO GAP · official test', url: 'https://download.scio.cz/2026_naWeb/GAP-T5-2024.pdf', week: 3, info: 'Повний тест GAP, який SCIO дає на scio.sk: 54 завдання, 80 хв, без калькулятора. У кількох завданнях — чеський контекст (крони, Чеський національний банк): це нормально, на розв’язання не впливає.' },
]

/** A note shown with the official tests: why there are only two. */
export const OFFICIAL_NOTE = 'Тут лише офіційні тести, які SCIO рекомендує для Словаччини і до яких є аудіо. Інші офіційні PDF — без запису аудіювання, тож аудіювання тренуємо в застосунку (воно є в пробних тестах і в Listening).'
