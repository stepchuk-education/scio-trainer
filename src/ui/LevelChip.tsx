/* CEFR level of a dictionary word, the same colours everywhere: B1 light, B2 orange, C1 dark, C2 outlined. */
const TONE: Record<string, string> = {
  A2: 'bg-matcha/60 text-ink', B1: 'bg-matcha text-ink', B2: 'bg-orange text-ink', C1: 'bg-fg text-bg', C2: 'border-2 border-fg text-fg',
}

export function LevelChip({ level, className = '' }: { level?: string; className?: string }) {
  if (!level) return null
  return <span title="Рівень слова (CEFR)" className={`inline-grid min-w-9 place-items-center rounded-full px-2 py-0.5 text-[11px] font-black tracking-wide ${TONE[level] ?? 'border border-line'} ${className}`}>{level}</span>
}
