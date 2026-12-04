import { useState } from 'react'
import { hourLabel, hourOrder } from '../../lib/dates'
import { slotLabelId } from '../../lib/slots'
import type { Slot } from '../../types'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { fieldCls } from '../ui/formClasses'

interface Props {
  hour: number
  current?: Slot
  dayStartHour: number
  onSave: (entries: Record<string, Slot | null>) => void
  onClose: () => void
}

/** Log what happened in an hour (and the next few). */
export function SlotEditor({ hour, current, dayStartHour, onSave, onClose }: Props) {
  const [labelId, setLabelId] = useState(slotLabelId(current) ?? '')
  const [note, setNote] = useState(current?.label ?? '')
  const [count, setCount] = useState(1)

  const order = hourOrder(dayStartHour)
  const pos = order.indexOf(hour)
  const maxCount = 24 - pos
  const targets = order.slice(pos, pos + Math.min(count, maxCount))
  const write = (slot: Slot | null) => {
    onSave(Object.fromEntries(targets.map((h) => [String(h), slot])))
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={`log ${hourLabel(hour)}:00`}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (labelId) write({ labelId, ...(note.trim() ? { label: note.trim() } : {}) })
        }}
      >
        <h2 className="font-display text-[22px] font-extrabold m-0">what happened · {hourLabel(hour)}:00</h2>
        <LabelPicker kind="activity" value={labelId} onChange={setLabelId} />
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="note (optional)" aria-label="note" className={fieldCls} />
        <label className="flex items-center gap-3 text-sm text-text-soft">
          apply to next
          <input
            type="number"
            min={1}
            max={maxCount}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(maxCount, Number(e.target.value) || 1)))}
            className="w-16 min-h-[44px] rounded-btn bg-surface-2 border-[1.5px] border-line-strong px-2 text-sm text-text font-mono"
          />
          {count === 1 ? 'hour' : 'hours'}
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!labelId}>
            save
          </Button>
          {current && (
            <Button variant="ghost" onClick={() => write(null)}>
              clear
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            cancel
          </Button>
        </div>
      </form>
    </Modal>
  )
}
