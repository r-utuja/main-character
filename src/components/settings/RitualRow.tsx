import { useState } from 'react'
import { textOn } from '../../lib/palette'
import { EVERY_DAY } from '../../lib/rituals-core'
import type { Ritual } from '../../types'
import { ColorPicker } from '../labels/ColorPicker'
import { RITUAL_ICONS, RitualIcon } from '../rituals/RitualIcon'
import { Field, TextField } from './fields'

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

interface Props {
  ritual: Ritual
  onChange: (data: Partial<Ritual>) => void
  onRemove: () => void
}

export function RitualRow({ ritual, onChange, onRemove }: Props) {
  const [open, setOpen] = useState(false)
  const days = ritual.days ?? EVERY_DAY
  const toggleDay = (day: number) => {
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort((a, b) => a - b)
    // at least one day stays on, so a ritual can't silently vanish
    if (next.length > 0) onChange({ days: next })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <span className="w-11 h-11 shrink-0 rounded-full flex items-center justify-center" style={{ background: ritual.color, color: textOn(ritual.color) }}>
          <RitualIcon icon={ritual.icon} />
        </span>
        <TextField value={ritual.name} label={`name of ${ritual.name}`} onCommit={(name) => onChange({ name })} />
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="min-h-[44px] px-2 bg-transparent border-0 text-xs font-bold text-lime">
          {open ? 'close' : 'edit'}
        </button>
        <button type="button" onClick={onRemove} className="min-h-[44px] px-2 bg-transparent border-0 text-xs font-bold text-muted hover:text-text">
          delete
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-3 pb-1">
          <Field label="icon">
            <div className="flex flex-wrap gap-1.5">
              {RITUAL_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  aria-label={`icon ${icon}`}
                  aria-pressed={ritual.icon === icon}
                  onClick={() => onChange({ icon })}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-text ${ritual.icon === icon ? 'bg-surface-2 border-2 border-lime' : 'bg-transparent border-[1.5px] border-line'}`}
                >
                  <RitualIcon icon={icon} />
                </button>
              ))}
            </div>
          </Field>
          <Field label="colour">
            <ColorPicker value={ritual.color} onChange={(color) => onChange({ color })} />
          </Field>
          <Field label="tiny version (optional, shown on minimum viable days)">
            <TextField allowEmpty placeholder="leave empty to show just the name" value={ritual.tiny ?? ''} label={`tiny version of ${ritual.name}`} onCommit={(tiny) => onChange({ tiny })} />
          </Field>
          <Field label="days it applies">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((name, i) => {
                const on = days.includes(i + 1)
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleDay(i + 1)}
                    className={`w-12 min-h-[44px] rounded-xl text-xs font-bold ${on ? 'bg-lime text-ink border-0' : 'bg-transparent border-[1.5px] border-line-strong text-muted'}`}
                  >
                    {name}
                  </button>
                )
              })}
            </div>
          </Field>
        </div>
      )}
    </div>
  )
}
