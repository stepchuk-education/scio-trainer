/**
 * Official SCIO tests (English NSZ and GAP) from the public archive (download.scio.cz) — linked, not copied.
 * Audio for Listening (Q1–12): SCIO publishes it only for March and April 2026 (`audio`); for the others — the app's listening practice.
 * SCIO does not publish answer keys for these PDFs.
 * `week` = the program week whose checkpoint this test suits.
 */
export interface OfficialTest { id: string; exam: 'en' | 'gap'; title: string; url: string; week: number; note?: string; info?: string; /** official recording for Listening (Q1–12), if SCIO publishes one */ audio?: string }

export const OFFICIAL_TESTS: OfficialTest[] = [
  { exam: 'gap', id: 'gapsampletest', title: 'GAP · official sample test', url: 'https://download.scio.cz/gapsampletest.pdf', week: 3, note: 'GAP mock 1', info: 'Офіційний зразок SCIO, 25 завдань (≈35 хв). Перше знайомство з реальним форматом.' },
  { exam: 'gap', id: 'scio-gap-online', title: 'GAP · SCIO online practice test', url: 'https://www.scioexams.com/gap-online-test', week: 8, note: 'Extra (paid, ≈5 €)', info: 'Офіційний онлайн-тест SCIO (платний) — за бажанням, додатково до пробного GAP у застосунку.' },
  { exam: 'gap', id: 'NCE-GAP-T5-2023', title: 'GAP · April 2023 (full test)', url: 'https://download.scio.cz/NCE-GAP-T5-2023.pdf', week: 7, note: 'GAP mock 3', info: 'Повний справжній тест: 54 завдання, 80 хв, без калькулятора. Друкуй або відкрий на екрані, засічи час.' },
  { exam: 'en', id: 'AJ-NSZ-2024-2025-T3', title: 'NSZ English 2024/25 · T3', url: 'https://download.scio.cz/2024-2025-testy-T3/AJ-NSZ-2024-2025-T3.pdf', week: 3, note: 'English mock 2' },
  { exam: 'en', id: 'AJ_NSZ_2024_2025_T4', title: 'NSZ English 2024/25 · T4', url: 'https://download.scio.cz/2024-2025-testy-T4/AJ_NSZ_2024_2025_T4.pdf', week: 4, note: 'English mock 3' },
  { exam: 'en', id: 'AJ_NSZ_2024_2025_T5', title: 'NSZ English 2024/25 · T5', url: 'https://download.scio.cz/2024-2025-testy-T5/AJ_NSZ_2024_2025_T5.pdf', week: 6, note: 'English mock 4' },
  { exam: 'en', id: 'AJ_NSZ_2025_2026_T5', title: 'NSZ English 2025/26 · T5', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T5.pdf', audio: 'https://download.scio.cz/testy-T56/AJ_2025_2026_T5.mp3', week: 8, note: 'English mock 6' },
  { exam: 'en', id: 'AJ-NSZ-2025-2026-T3', title: 'NSZ English 2025/26 · T3', url: 'https://download.scio.cz/2025-2026-testy-na-web-T3/AJ-NSZ-2025-2026-T3.pdf', week: 10, note: 'Phase 2' },
  { exam: 'en', id: 'AJ_NSZ_2025_2026_T6_6', title: 'NSZ English 2025/26 · T6', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T6_6.pdf', audio: 'https://download.scio.cz/testy-T56/AJ_2025_2026_T6.mp3', week: 10, note: 'Phase 2' },
  { exam: 'en', id: 'AJ_NSZ_2024_2025_T6', title: 'NSZ English 2024/25 · T6', url: 'https://download.scio.cz/2024-2025-T6T7/AJ_NSZ_2024_2025_T6.pdf', week: 11, note: 'Extra' },
]
