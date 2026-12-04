import type { ButtonHTMLAttributes } from 'react'
import { textOn } from '../../lib/palette'
import type { Label } from '../../types'

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  label: Pick<Label, 'name' | 'color'> | undefined
  /** Unselected chips are outlined, with the colour as a dot. */
  selected?: boolean
}

/** A label as a chip. Without onClick it is plain text. A missing label reads "no label". */
export function LabelChip({ label, selected = true, className = '', onClick, ...rest }: Props) {
  const filled = selected && label
  const style = filled ? { background: label.color, color: textOn(label.color) } : undefined
  const look = `inline-flex items-center gap-1.5 rounded-full px-3 text-xs font-bold ${filled ? 'border-0' : 'bg-transparent border-[1.5px] border-line-strong text-text-soft'} ${className}`
  const body = (
    <>
      {!filled && label && <span className="w-2 h-2 rounded-full" style={{ background: label.color }} />}
      {label?.name ?? 'no label'}
    </>
  )
  if (!onClick) {
    return (
      <span style={style} className={`${look} min-h-[26px]`}>
        {body}
      </span>
    )
  }
  return (
    <button type="button" style={style} onClick={onClick} className={`${look} min-h-[36px]`} {...rest}>
      {body}
    </button>
  )
}
