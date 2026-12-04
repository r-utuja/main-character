import { textOn } from '../../lib/palette'

interface Props {
  value: string
  label: string
  bg?: string
  rotate: number
  leak?: boolean
}

/** Big tilted number with a short caption. */
export function StatSticker({ value, label, bg = '#B8A6FF', rotate, leak = false }: Props) {
  return (
    <div
      className={`rounded-2xl px-4 py-3 flex flex-col gap-0.5 ${leak ? 'mc-leak border-[1.5px] border-startup' : ''}`}
      style={{ background: leak ? undefined : bg, color: leak ? undefined : textOn(bg), transform: `rotate(${rotate}deg)` }}
    >
      <span className={`font-display text-[32px] font-extrabold tracking-[-0.03em] leading-none ${leak ? 'text-startup' : ''}`}>{value}</span>
      <span className={`text-xs font-semibold ${leak ? 'text-text' : ''}`}>{label}</span>
    </div>
  )
}
