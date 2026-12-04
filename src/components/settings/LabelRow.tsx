import { useState } from 'react'
import { textOn } from '../../lib/palette'
import type { Label } from '../../types'
import { ColorPicker } from '../labels/ColorPicker'
import { NumberField, TextField } from './fields'

interface Props {
  label: Label
  onChange: (data: Partial<Label>) => void
  onRemove: () => void
}

export function LabelRow({ label, onChange, onRemove }: Props) {
  const [picking, setPicking] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-label={`colour of ${label.name}`}
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
          className="w-11 h-11 shrink-0 rounded-xl border-0 font-extrabold text-sm"
          style={{ background: label.color, color: textOn(label.color) }}
        >
          Aa
        </button>
        <div className="flex-1 min-w-[140px]">
          <TextField value={label.name} label={`name of ${label.name}`} onCommit={(name) => onChange({ name })} />
        </div>
        {label.kind === 'activity' && (
          <>
            <button
              type="button"
              aria-pressed={!!label.isLeak}
              onClick={() => onChange({ isLeak: !label.isLeak })}
              className={`min-h-[44px] px-3 rounded-btn text-xs font-bold ${label.isLeak ? 'mc-leak border-[1.5px] border-startup text-text' : 'bg-transparent border-[1.5px] border-line-strong text-muted'}`}
            >
              {label.isLeak ? 'counts as leak' : 'leak?'}
            </button>
            <label className="flex items-center gap-1.5 font-mono text-[11px] text-muted">
              <NumberField value={label.weeklyTargetHours ?? 0} min={0} max={168} label={`weekly target hours for ${label.name}`} width="w-[72px]" onCommit={(n) => onChange({ weeklyTargetHours: n })} />
              h/wk
            </label>
          </>
        )}
        <button type="button" onClick={onRemove} className="min-h-[44px] px-2 bg-transparent border-0 text-xs font-bold text-muted hover:text-text">
          remove
        </button>
      </div>
      {picking && <ColorPicker value={label.color} onChange={(color) => onChange({ color })} />}
    </div>
  )
}
