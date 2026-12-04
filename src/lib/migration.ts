// Pure v1 -> v2 mapping functions. The Firestore side lives in migrate.ts.
import type { DayDoc, Expense, Habit, Label, Ritual, Session, Task, TaskStatus, Ticket, TicketStatus, UserDoc } from '../types'
import { SEED_LABELS, moneyLabelId, priorityLabelId } from './labels-core'
import { EVERY_DAY } from './rituals-core'

export const DONE_VISIBLE_MS = 24 * 3600000

/** Seed labels, with the v1 weekly budgets carried over as targets on the matching activity labels. */
export function seedLabels(weeklyBudgetHours: Partial<UserDoc['weeklyBudgetHours']> = {}): Label[] {
  const budgets: Record<string, number | undefined> = weeklyBudgetHours
  return SEED_LABELS.map((label) => {
    const hours = label.kind === 'activity' ? budgets[label.id] : undefined
    return hours && hours > 0 ? { ...label, weeklyTargetHours: hours } : label
  })
}

/** A habit becomes a ritual that applies every day. It keeps its id, so past ticks still count. */
export function habitToRitual(habit: Habit): Ritual {
  return {
    id: habit.id,
    name: habit.name ?? 'ritual',
    icon: habit.icon ?? 'dot',
    color: habit.color ?? '#CDF56A',
    tiny: habit.tiny ?? '',
    days: EVERY_DAY,
    order: habit.order ?? 0,
    archived: habit.archived ?? false,
  }
}

const STATUS: Record<TicketStatus, TaskStatus> = { todo: 'todo', progress: 'ongoing', review: 'review', done: 'done' }

/** Subtasks and the blocked reason have no v2 field, so they are kept as a note. */
function ticketNote(t: Ticket): string {
  const lines = (t.subtasks ?? []).map((s) => `${s.done ? '[x]' : '[ ]'} ${s.text}`)
  if (t.blocked) lines.unshift(`blocked: ${t.blockedReason || 'no reason given'}`)
  return lines.join('\n')
}

export function ticketToTask(ticket: Ticket, order: number, now: number): Task {
  const status = STATUS[ticket.status] ?? 'todo'
  const doneAt = status === 'done' ? (ticket.doneAt ?? ticket.createdAt ?? now) : undefined
  return {
    id: `ticket-${ticket.id}`,
    title: ticket.title ?? 'untitled',
    labelId: ticket.cat ?? 'other',
    priorityId: priorityLabelId(ticket.priority),
    status,
    order,
    deadline: ticket.due || undefined,
    note: ticketNote(ticket) || undefined,
    createdAt: ticket.createdAt ?? now,
    doneAt,
    archived: doneAt !== undefined && now - doneAt > DONE_VISIBLE_MS,
  }
}

/** Today's unfinished big 3 become to-dos. A task linked to a ticket is skipped: the ticket already moved across. */
export function big3ToTasks(day: Partial<DayDoc> | undefined, ticketIds: Set<string>, startOrder: number, now: number): Task[] {
  return (day?.big3 ?? [])
    .filter((t) => !t.done && !(t.ticketId && ticketIds.has(t.ticketId)))
    .map((t, i) => ({
      id: `big3-${t.id}`,
      title: t.title,
      labelId: t.cat ?? 'other',
      priorityId: priorityLabelId('med'),
      status: 'todo' as const,
      order: startOrder + i,
      createdAt: now,
      archived: false,
    }))
}

/** Merge patch giving every actual slot a labelId. Plan slots are ignored. null when nothing needs changing. */
export function actualLabelPatch(day: Partial<DayDoc>): { actual: Record<string, { labelId: string }> } | null {
  const actual: Record<string, { labelId: string }> = {}
  for (const [hour, slot] of Object.entries(day.actual ?? {})) {
    if (slot?.cat && !slot.labelId) actual[hour] = { labelId: slot.cat }
  }
  return Object.keys(actual).length > 0 ? { actual } : null
}

export function sessionLabelPatch(session: Partial<Pick<Session, 'cat' | 'labelId'>>): { labelId: string } | null {
  return session.labelId ? null : { labelId: session.cat ?? 'other' }
}

export function expenseLabelPatch(expense: Partial<Pick<Expense, 'cat' | 'labelId'>>): { labelId: string } | null {
  return expense.labelId ? null : { labelId: moneyLabelId(expense.cat) }
}
