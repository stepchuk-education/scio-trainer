/** Words: the goal (all words) as a ring, coloured by status. Track = still new. */
export interface DonutPart { value: number; color: string; label: string }

export default function Donut({ parts, total, center, sub, size = 148 }: { parts: DonutPart[]; total: number; center: string; sub: string; size?: number }) {
  const sw = 18, r = (size - sw) / 2, c = 2 * Math.PI * r
  const gap = 2.5
  let offset = 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${center} ${sub}`} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track, #e4e2db)" strokeWidth={sw} className="[--track:#e4e2db] dark:[--track:#2c2c2c]" />
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        {parts.filter((p) => p.value > 0).map((p) => {
          const len = (p.value / Math.max(1, total)) * c
          const el = (
            <circle key={p.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={sw}
              strokeDasharray={`${Math.max(0.01, len - gap)} ${c}`} strokeDashoffset={-offset}>
              <title>{`${p.label}: ${p.value}`}</title>
            </circle>
          )
          offset += len
          return el
        })}
      </g>
      <text x="50%" y="47%" textAnchor="middle" className="fill-current" style={{ fontWeight: 900, fontSize: size * 0.22 }}>{center}</text>
      <text x="50%" y="63%" textAnchor="middle" className="fill-current" style={{ fontWeight: 700, fontSize: 11, opacity: 0.6 }}>{sub}</text>
    </svg>
  )
}
