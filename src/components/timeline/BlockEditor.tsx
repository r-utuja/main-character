import { useState } from 'react'
import { minutesSinceDayStart, shortDayLabel } from '../../lib/dates'
import { DAY_MIN, pieceTimes, type Range } from '../../lib/timeline'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { fieldCls } from '../ui/formClasses'

export interface Draft {
  date: string
  range: Range
  labelId: string
  note: string
}

interface Props {
  draft: Draft
  dayStartHour: number
  existing: boolean
  onSave: (draft: Draft) => void
  onDelete: () => void
  onClose: () => void
}

/** From, to, label and note for one block. */
export function BlockEditor({ draft, dayStartHour, existing, onSave, onDelete, onClose }: Props) {
  const initial = pieceTimes(draft.range, dayStartHour)
  const [from, setFrom] = useState(initial.start)
  const [to, setTo] = useState(initial.end)
  const [labelId, setLabelId] = useState(draft.labelId)
  const [note, setNote] = useState(draft.note)
  const valid = from !== '' && to !== '' && from !== to

  const submit = () => {
    const start = minutesSinceDayStart(from, dayStartHour)
    let end = minutesSinceDayStart(to, dayStartHour)
    // an end before the start runs into the next day
    if (end <= start) end += DAY_MIN
    onSave({ date: draft.date, range: { start, end }, labelId, note })
  }

  return (
    <Modal open onClose={onClose} title={existing ? 'edit time block' : 'add time block'}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) submit()
        }}
      >
        <h2 className="font-display text-[22px] font-extrabold m-0">what happened · {shortDayLabel(draft.date).toLowerCase()}</h2>
        <div className="flex gap-3">
          <label className="flex flex-col gap-1 text-xs text-muted flex-1">
            from
            <input type="time" value={from} onChange={(e) => setFrom(e.target.value)} className={`${fieldCls} font-mono`} />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted flex-1">
            to
            <input type="time" value={to} onChange={(e) => setTo(e.target.value)} className={`${fieldCls} font-mono`} />
          </label>
        </div>
        <LabelPicker kind="activity" value={labelId} onChange={setLabelId} clearable />
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="note (optional)" aria-label="note" className={fieldCls} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!valid}>
            save
          </Button>
          <Button variant="ghost" onClick={onClose}>
            cancel
          </Button>
          {existing && (
            <Button variant="ghost" className="ml-auto" onClick={onDelete}>
              delete
            </Button>
          )}
        </div>
      </form>
    </Modal>
  )
}
