import { textOn } from '../../lib/palette'
import type { Label } from '../../types'

interface Props {
  priorities: Label[]
  value: string | undefined
  title: string
  onChange: (id: string) => void
}

/** The priority chip: click it to change the priority. */
export function PrioritySelect({ priorities, value, title, onChange }: Props) {
  const current = priorities.find((p) => p.id === value)
  const options = priorities.filter((p) => !p.archived || p.id === value)
  return (
    <select
      aria-label={`priority of ${title}`}
      value={current?.id ?? ''}
      onChange={(e) => onChange(e.target.value)}
      onPointerDown={(e) => e.stopPropagation()}
      className="min-h-[36px] shrink-0 rounded-full border-[1.5px] border-line-strong bg-surface-2 text-text px-2.5 text-xs font-bold cursor-pointer"
      style={current ? { background: current.color, borderColor: current.color, color: textOn(current.color) } : undefined}
    >
      {!current && <option value="">priority</option>}
      {options.map((p) => (
        <option key={p.id} value={p.id} style={{ background: '#1D1A23', color: '#F3EFE7' }}>
          {p.name}
        </option>
      ))}
    </select>
  )
}
