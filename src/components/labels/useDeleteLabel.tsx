import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { deleteLabel, findLabelUses, type LabelRef } from '../../lib/labels'
import { toast } from '../../lib/toast'
import type { Label, LabelKind } from '../../types'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { LabelChip } from './LabelChip'

/** Delete a label. If anything carries it, ask where those items should go first. */
export function useDeleteLabel(kind: LabelKind, onDeleted?: (id: string, moveTo: string) => void) {
  const { user } = useAuth()
  const { all } = useLabels(kind)
  const [pending, setPending] = useState<{ label: Label; uses: LabelRef[] } | null>(null)
  const [moveTo, setMoveTo] = useState('')

  const run = async (label: Label, uses: LabelRef[], target: string) => {
    if (!user) return
    setPending(null)
    onDeleted?.(label.id, target)
    if (await deleteLabel(user.uid, label, uses, target)) toast(`deleted ${label.name}.`)
  }

  const ask = async (label: Label) => {
    if (!user) return
    try {
      const uses = await findLabelUses(user.uid, label)
      if (uses.length === 0) return void run(label, uses, '')
      setMoveTo('')
      setPending({ label, uses })
    } catch (err) {
      console.error(err)
      toast('deleting a label needs a connection. try again in a bit.')
    }
  }

  const count = pending?.uses.length ?? 0
  const dialog =
    pending &&
    createPortal(
      <Modal open onClose={() => setPending(null)} title={`delete ${pending.label.name}`}>
        <div className="flex flex-col gap-4">
          <h2 className="m-0 font-display text-[22px] font-extrabold">delete “{pending.label.name}”?</h2>
          <p className="m-0 text-sm text-text-soft">
            this label is on {count} {count === 1 ? 'item' : 'items'}. move them to another label or leave them unlabelled.
          </p>
          <div role="group" aria-label="move items to" className="flex flex-wrap gap-2">
            <LabelChip label={undefined} selected={false} aria-pressed={moveTo === ''} onClick={() => setMoveTo('')} className={moveTo === '' ? '!border-lime !text-lime' : ''} />
            {all
              .filter((l) => l.id !== pending.label.id)
              .map((l) => (
                <LabelChip key={l.id} label={l} selected={l.id === moveTo} aria-pressed={l.id === moveTo} onClick={() => setMoveTo(l.id)} />
              ))}
          </div>
          <div className="flex gap-2">
            <Button onClick={() => void run(pending.label, pending.uses, moveTo)}>delete label</Button>
            <Button variant="ghost" onClick={() => setPending(null)}>
              keep it
            </Button>
          </div>
        </div>
      </Modal>,
      document.body,
    )

  return { ask: (label: Label) => void ask(label), dialog }
}
