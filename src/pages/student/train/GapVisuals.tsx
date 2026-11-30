import { useState } from 'react'
import type { Chart, Grid } from '../../../content/gap2'

const COLORS = ['var(--color-orange)', 'var(--fg)', 'var(--color-matcha)']

/** Simple, readable SVG charts (bar / line) and tables for GAP graph questions. */
export function ChartView({ chart }: { chart: Chart }) {
  if (chart.kind === 'table') {
    return (
      <div className="overflow-x-auto">
        <div className="eyebrow mb-3">{chart.title}{chart.unit ? ` (${chart.unit})` : ''}</div>
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-line text-left"><th className="py-2" />{chart.labels.map((l) => <th key={l} className="py-2 font-bold">{l}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {chart.series.map((s) => <tr key={s.name}><td className="py-2 font-bold">{s.name}</td>{s.values.map((v, k) => <td key={k} className="py-2">{v}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    )
  }
  const W = 520, H = 280, L = 44, R = 12, T = 16, B = 34
  const all = chart.series.flatMap((s) => s.values)
  const min = Math.min(0, ...all), max = Math.max(...all)
  const step = niceStep((max - min) / 5)
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step
  const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo))
  const n = chart.labels.length
  const x = (i: number) => L + ((W - L - R) * (i + 0.5)) / n
  const ticks: number[] = []
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100)
  return (
    <div>
      <div className="eyebrow mb-2">{chart.title}{chart.unit ? ` (${chart.unit})` : ''}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={chart.title}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeWidth={t === 0 ? 1.5 : 1} />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{t}</text>
          </g>
        ))}
        {chart.labels.map((l, i) => <text key={l} x={x(i)} y={H - 12} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--fg)">{l}</text>)}
        {chart.kind === 'bar' && chart.series.map((s, si) => s.values.map((v, i) => {
          const bw = ((W - L - R) / n) * 0.6 / chart.series.length
          const bx = x(i) - ((W - L - R) / n) * 0.3 + si * bw
          return (
            <g key={`${si}-${i}`}>
              <rect x={bx} y={Math.min(y(v), y(0))} width={bw - 2} height={Math.abs(y(v) - y(0))} fill={COLORS[si % 3]} rx="3" />
              <text x={bx + bw / 2 - 1} y={y(v) - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--fg)">{v}</text>
            </g>
          )
        }))}
        {chart.kind === 'line' && chart.series.map((s, si) => (
          <g key={s.name}>
            <polyline fill="none" stroke={COLORS[si % 3]} strokeWidth="3" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
            {s.values.map((v, i) => (
              <g key={i}>
                <circle cx={x(i)} cy={y(v)} r="4.5" fill={COLORS[si % 3]} />
                <text x={x(i)} y={y(v) + (si === 0 ? -9 : 17)} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--fg)">{v}</text>
              </g>
            ))}
          </g>
        ))}
      </svg>
      {chart.series.length > 1 && (
        <div className="mt-1 flex flex-wrap gap-4 text-sm font-semibold">
          {chart.series.map((s, si) => <span key={s.name} className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full" style={{ background: COLORS[si % 3] }} />{s.name}</span>)}
        </div>
      )}
    </div>
  )
}

function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw || 1)))
  for (const m of [1, 2, 5, 10]) if (m * p >= raw) return m * p
  return 10 * p
}

/** Scratch grid for logic puzzles: tap a cell to cycle  · → ✗ → ✓ */
export function GridScratch({ grid }: { grid: Grid }) {
  const [cells, setCells] = useState<Record<string, 0 | 1 | 2>>({})
  const tap = (k: string) => setCells((c) => ({ ...c, [k]: (((c[k] ?? 0) + 1) % 3) as 0 | 1 | 2 }))
  return (
    <div className="mt-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="eyebrow">Scratch grid</span>
        <button className="text-xs font-bold underline" onClick={() => setCells({})}>clear</button>
      </div>
      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead><tr><th />{grid.cols.map((c) => <th key={c} className="px-1 pb-1 text-xs font-bold">{c}</th>)}</tr></thead>
          <tbody>
            {grid.rows.map((r) => (
              <tr key={r}>
                <td className="pr-2 font-bold">{r}</td>
                {grid.cols.map((c) => {
                  const v = cells[`${r}|${c}`] ?? 0
                  return (
                    <td key={c} className="p-0.5">
                      <button onClick={() => tap(`${r}|${c}`)} aria-label={`${r} ${c}`}
                        className={`grid h-9 w-9 place-items-center rounded-lg border text-base font-black ${v === 2 ? 'border-matcha bg-matcha text-ink' : v === 1 ? 'border-line bg-orange-100 text-orange-700' : 'border-line bg-bg'}`}>
                        {v === 2 ? '✓' : v === 1 ? '✗' : ''}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-xs text-muted" lang="uk">Тап по клітинці: ✗ — ні, ✓ — так. Чернетка не зберігається.</p>
    </div>
  )
}
