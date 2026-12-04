import { useState } from 'react'
import { PALETTE, isHex } from '../../lib/palette'

interface Props {
  value: string
  onChange: (color: string) => void
}

/** The curated palette plus a custom #RRGGBB box. */
export function ColorPicker({ value, onChange }: Props) {
  const [hex, setHex] = useState(value)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setHex(value)
  }
  const commit = () => {
    const next = (hex.startsWith('#') ? hex : `#${hex}`).trim().toUpperCase()
    if (!isHex(next)) setHex(value)
    else if (next !== value.toUpperCase()) onChange(next)
  }
  return (
    <div className="flex flex-wrap items-center gap-0.5">
      {PALETTE.map((p) => {
        const active = value.toUpperCase() === p.color
        return (
          <button
            key={p.color}
            type="button"
            aria-label={`colour ${p.name}`}
            aria-pressed={active}
            onClick={() => onChange(p.color)}
            className="w-9 h-9 bg-transparent border-0 p-0 flex items-center justify-center"
          >
            <span className="w-6 h-6 rounded-full" style={{ background: p.color, outline: active ? '2px solid #F3EFE7' : 'none', outlineOffset: 2 }} />
          </button>
        )
      })}
      <input
        value={hex}
        maxLength={7}
        aria-label="custom hex colour"
        onChange={(e) => setHex(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          commit()
        }}
        className="ml-1.5 w-24 min-h-[36px] rounded-btn bg-surface-2 border-[1.5px] border-line-strong px-2 font-mono text-xs text-text"
      />
    </div>
  )
}
