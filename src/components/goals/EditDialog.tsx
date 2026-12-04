import { useState, type ReactNode } from 'react'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { fieldCls } from '../ui/formClasses'

export interface EditDraft {
  title: string
  deadline: string
  labelId: string
  note: string
}

interface Props {
  heading: string
  initial: EditDraft
  /** goals also have a label and a note */
  full?: boolean
  onSave: (draft: EditDraft) => void
  onClose: () => void
  /** delete controls */
  children: ReactNode
}

export function EditDialog({ heading, initial, full = false, onSave, onClose, children }: Props) {
  const [d, setD] = useState(initial)
  const set = (patch: Partial<EditDraft>) => setD((prev) => ({ ...prev, ...patch }))
  const valid = d.title.trim() && d.deadline

  return (
    <Modal open onClose={onClose} title={heading}>
      <form
        className="flex flex-col gap-4 max-h-[65vh] overflow-y-auto"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          onSave(d)
          onClose()
        }}
      >
        <h2 className="m-0 font-display text-[22px] font-extrabold">{heading}</h2>
        <input autoFocus aria-label="title" value={d.title} onChange={(e) => set({ title: e.target.value })} className={fieldCls} />
        <label className="flex flex-col gap-1 text-xs text-muted">
          deadline
          <input type="date" value={d.deadline} onChange={(e) => set({ deadline: e.target.value })} className={fieldCls} />
        </label>
        {full && (
          <>
            <LabelPicker kind="activity" value={d.labelId} onChange={(labelId) => set({ labelId })} clearable />
            <textarea rows={3} aria-label="note" placeholder="note (optional)" value={d.note} onChange={(e) => set({ note: e.target.value })} className={`${fieldCls} py-2.5`} />
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!valid}>
            save
          </Button>
          <Button variant="ghost" onClick={onClose}>
            cancel
          </Button>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">{children}</div>
      </form>
    </Modal>
  )
}
