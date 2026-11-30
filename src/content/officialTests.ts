/**
 * Official Scio NSZ English tests from the public archive (download.scio.cz) — linked, not copied.
 * The audio for Listening (Q1–12) is not in the open archive: use the app’s listening practice instead.
 * `week` = the program week whose checkpoint this test suits.
 */
export interface OfficialTest { id: string; title: string; url: string; week: number; note?: string }

export const OFFICIAL_TESTS: OfficialTest[] = [
  { id: 'AJ-NSZ-2024-2025-T3', title: 'NSZ English 2024/25 · T3', url: 'https://download.scio.cz/2024-2025-testy-T3/AJ-NSZ-2024-2025-T3.pdf', week: 2, note: 'English mock 1' },
  { id: 'AJ_NSZ_2024_2025_T4', title: 'NSZ English 2024/25 · T4', url: 'https://download.scio.cz/2024-2025-testy-T4/AJ_NSZ_2024_2025_T4.pdf', week: 4, note: 'English mock 2' },
  { id: 'AJ_NSZ_2024_2025_T5', title: 'NSZ English 2024/25 · T5', url: 'https://download.scio.cz/2024-2025-testy-T5/AJ_NSZ_2024_2025_T5.pdf', week: 6, note: 'English mock 3' },
  { id: 'AJ_NSZ_2025_2026_T5', title: 'NSZ English 2025/26 · T5', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T5.pdf', week: 8, note: 'English mock 4' },
  { id: 'AJ-NSZ-2025-2026-T3', title: 'NSZ English 2025/26 · T3', url: 'https://download.scio.cz/2025-2026-testy-na-web-T3/AJ-NSZ-2025-2026-T3.pdf', week: 10, note: 'Phase 2' },
  { id: 'AJ_NSZ_2025_2026_T6_6', title: 'NSZ English 2025/26 · T6', url: 'https://download.scio.cz/testy-T56/AJ_NSZ_2025_2026_T6_6.pdf', week: 10, note: 'Phase 2' },
  { id: 'AJ_NSZ_2024_2025_T6', title: 'NSZ English 2024/25 · T6', url: 'https://download.scio.cz/2024-2025-T6T7/AJ_NSZ_2024_2025_T6.pdf', week: 11, note: 'Extra' },
]
