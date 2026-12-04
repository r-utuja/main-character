import { toHours, type Slice } from '../../lib/timeline'
import type { Label } from '../../types'

const R = 40
const LENGTH = 2 * Math.PI * R

/** Hand-drawn donut: where the tracked time went. */
export function Donut({ slices, labels }: { slices: Slice[]; labels: Map<string, Label> }) {
  if (slices.length === 0) return <p className="m-0 text-sm text-muted">nothing tracked yet. drag across a row to add time.</p>
  const rows = slices.map((s, i) => ({
    ...s,
    name: labels.get(s.labelId)?.name ?? 'no label',
    color: labels.get(s.labelId)?.color ?? '#6B6477',
    before: slices.slice(0, i).reduce((sum, x) => sum + x.share, 0),
  }))
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 100 100" width="150" height="150" role="img" aria-label="time by label" className="-rotate-90">
        {rows.map((s) => (
          <circle key={s.labelId} cx="50" cy="50" r={R} fill="none" stroke={s.color} strokeWidth="18" strokeDasharray={`${s.share * LENGTH} ${LENGTH}`} strokeDashoffset={-s.before * LENGTH} />
        ))}
      </svg>
      <ul className="list-none m-0 p-0 flex flex-col gap-1.5 min-w-[220px]">
        {rows.map((s) => (
          <li key={s.labelId} className="grid grid-cols-[12px_minmax(0,1fr)_48px_40px] gap-2 items-center text-[13px]">
            <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: s.color }} />
            <span className="font-semibold truncate">{s.name}</span>
            <span className="font-mono text-[11px] text-right">{toHours(s.minutes).toFixed(1)}h</span>
            <span className="font-mono text-[11px] text-right text-muted">{Math.round(s.share * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
