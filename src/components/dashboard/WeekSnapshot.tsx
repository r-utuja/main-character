import { Link } from 'react-router-dom'
import { useLabels } from '../../hooks/useLabels'
import { hoursByLabel } from '../../lib/metrics'
import type { DayDoc } from '../../types'
import { Bar } from '../ui/Bar'
import { cardTitleCls } from '../ui/formClasses'

/** Hours tracked this week per activity label, against the optional weekly target. */
export function WeekSnapshot({ days }: { days: Partial<DayDoc>[] }) {
  const { all } = useLabels('activity')
  const spent = hoursByLabel(days)
  const rows = all.filter((l) => (spent[l.id] ?? 0) > 0 || (!l.archived && (l.weeklyTargetHours ?? 0) > 0))
  const max = Math.max(1, ...rows.map((l) => spent[l.id] ?? 0))

  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
      <div className="flex justify-between items-baseline">
        <h2 className={cardTitleCls}>this week</h2>
        <Link to="/track" className="text-xs font-bold">
          track →
        </Link>
      </div>
      {rows.length === 0 && <p className="m-0 text-sm text-muted">no hours logged yet. tap a cell above.</p>}
      {rows.map((l) => {
        const hours = spent[l.id] ?? 0
        const target = l.weeklyTargetHours ?? 0
        return (
          <div key={l.id} className="grid grid-cols-[96px_minmax(0,1fr)_64px] gap-3 items-center">
            <span className="text-[13px] font-semibold truncate">{l.name}</span>
            <Bar value={hours / (target > 0 ? target : max)} color={l.color} />
            <span className="font-mono text-[11px] font-semibold text-right">{target > 0 ? `${hours}/${target}h` : `${hours}h`}</span>
          </div>
        )
      })}
    </section>
  )
}
