// Tracked hours. A slot points at an activity label; v1 slots only had `cat`, whose value is the seed label id.
import type { Label, Slot } from '../types'

export function slotLabelId(slot: Partial<Slot> | undefined): string | undefined {
  return slot?.labelId ?? slot?.cat
}

export interface SlotLook {
  className: string
  style: { background?: string }
}

/** How a cell is painted: empty = dashed, leak = neutral stripes, otherwise the label colour. */
export function slotLook(slot: Slot | undefined, labels: Map<string, Label>): SlotLook {
  const id = slotLabelId(slot)
  if (!id) return { className: 'border-[1.5px] border-dashed border-line', style: {} }
  const label = labels.get(id)
  if (label?.isLeak) return { className: 'mc-leak border-[1.5px] border-startup', style: {} }
  return { className: 'border-0', style: { background: label?.color ?? '#4A4356' } }
}

export function slotName(slot: Slot | undefined, labels: Map<string, Label>): string {
  const id = slotLabelId(slot)
  return id ? (labels.get(id)?.name ?? 'removed label') : 'empty'
}
