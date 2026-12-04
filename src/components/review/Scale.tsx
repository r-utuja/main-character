import { capsCls } from '../ui/formClasses'

interface Props {
  label: string
  /** one button per colour, numbered from 1 */
  colors: string[]
  value?: number
  onPick: (n: number) => void
}

export function Scale({ label, colors, value, onPick }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={capsCls}>{label}</span>
      <div role="group" aria-label={label} className="flex gap-1.5">
        {colors.map((color, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={value === i + 1}
            aria-label={`${label.toLowerCase()} ${i + 1} of ${colors.length}`}
            onClick={() => onPick(i + 1)}
            className={`flex-1 min-w-0 h-12 rounded-xl font-mono text-sm font-semibold text-ink border-2 ${value === i + 1 ? 'border-text -rotate-3' : 'border-transparent opacity-60'}`}
            style={{ background: color }}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}
