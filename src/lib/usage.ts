// Which labels and rituals saved data refers to. Decides archive vs delete.
import type { DayDoc, Expense, Session, Task, Ticket } from '../types'
import { moneyLabelId, priorityLabelId } from './labels-core'

export interface UsageData {
  days?: Partial<DayDoc>[]
  tasks?: Partial<Task>[]
  plans?: { labelId?: string }[]
  sessions?: Partial<Session>[]
  expenses?: Partial<Expense>[]
  tickets?: Partial<Ticket>[]
}

/** Every label id referenced anywhere, including v1 category fields that map to a label. */
export function usedLabelIds(data: UsageData): Set<string> {
  const used = new Set<string>()
  const add = (id: string | undefined) => {
    if (id) used.add(id)
  }
  for (const d of data.days ?? []) {
    for (const slot of Object.values(d.actual ?? {})) add(slot.labelId ?? slot.cat)
    for (const slot of Object.values(d.plan ?? {})) add(slot.cat)
    for (const t of d.big3 ?? []) add(t.cat)
  }
  for (const t of data.tasks ?? []) {
    add(t.labelId)
    add(t.priorityId)
  }
  for (const p of data.plans ?? []) add(p.labelId)
  for (const s of data.sessions ?? []) add(s.labelId ?? s.cat)
  for (const e of data.expenses ?? []) add(e.labelId ?? (e.cat ? moneyLabelId(e.cat) : undefined))
  for (const t of data.tickets ?? []) {
    add(t.cat)
    if (t.priority) add(priorityLabelId(t.priority))
  }
  return used
}

export function ritualIsUsed(id: string, days: Partial<DayDoc>[]): boolean {
  return days.some((d) => d.habits?.[id])
}
