// v1/v2 hour slots, read only by the migration. A slot points at an activity label; v1 slots only had `cat`, whose value is the seed label id.
import type { Slot } from '../types'

export function slotLabelId(slot: Partial<Slot> | undefined): string | undefined {
  return slot?.labelId ?? slot?.cat
}


