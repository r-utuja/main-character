import { useLabels } from '../../hooks/useLabels'

export function Legend() {
  const { active } = useLabels('activity')
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {active.map((l) => (
        <span key={l.id} className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
          <span className={`w-2.5 h-2.5 rounded-[3px] ${l.isLeak ? 'mc-leak border border-startup' : ''}`} style={l.isLeak ? undefined : { background: l.color }} />
          {l.name}
        </span>
      ))}
    </div>
  )
}
