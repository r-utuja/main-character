import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { addLabel } from '../../lib/labels'
import { nextOrder } from '../../lib/labels-core'
import { PALETTE } from '../../lib/palette'
import type { LabelKind } from '../../types'
import { Button } from '../ui/Button'
import { ColorPicker } from './ColorPicker'
import { LabelChip } from './LabelChip'

interface Props {
  kind: LabelKind
  value: string | undefined
  onChange: (id: string) => void
  /** Clicking the chosen label again clears it (onChange gets ''). */
  clearable?: boolean
}

/** Pick one label of a kind, or make a new one on the spot. Safe to use inside a form. */
export function LabelPicker({ kind, value, onChange, clearable = false }: Props) {
  const { user } = useAuth()
  const { all, active, loading } = useLabels(kind)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [color, setColor] = useState(PALETTE[0].color)

  // Archived labels are hidden, except the one already chosen.
  const shown = all.filter((l) => !l.archived || l.id === value)

  const open = () => {
    setColor(PALETTE[active.length % PALETTE.length].color)
    setAdding(true)
  }
  const create = () => {
    const trimmed = name.trim()
    if (!trimmed || !user) return
    onChange(addLabel(user.uid, { kind, name: trimmed, color, order: nextOrder(all), archived: false }))
    setName('')
    setAdding(false)
  }

  if (loading) return <span className="font-mono text-[11px] text-muted">LOADING…</span>

  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label={`${kind} label`} className="flex flex-wrap items-center gap-2">
        {shown.map((l) => (
          <LabelChip key={l.id} label={l} selected={l.id === value} aria-pressed={l.id === value} onClick={() => onChange(clearable && l.id === value ? '' : l.id)} />
        ))}
        {!adding && (
          <button type="button" onClick={open} className="min-h-[36px] px-3 rounded-full bg-transparent border-[1.5px] border-dashed border-line-strong text-xs font-bold text-muted">
            + new label
          </button>
        )}
      </div>
      {adding && (
        <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-line p-3">
          <input
            autoFocus
            value={name}
            placeholder="label name"
            aria-label="new label name"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              create()
            }}
            className="min-h-[44px] rounded-btn bg-surface-2 border-[1.5px] border-line-strong px-3 text-sm text-text"
          />
          <ColorPicker value={color} onChange={setColor} />
          <div className="flex gap-2">
            <Button onClick={create} disabled={!name.trim()}>
              add label
            </Button>
            <Button variant="ghost" onClick={() => setAdding(false)}>
              cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
