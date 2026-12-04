// Pure to-do helpers. One task object feeds the list, the board and the dashboard.
import type { Label, Task, TaskStatus } from '../types'

export const STATUSES: { value: TaskStatus; name: string }[] = [
  { value: 'todo', name: 'to do' },
  { value: 'ongoing', name: 'ongoing' },
  { value: 'review', name: 'review' },
  { value: 'done', name: 'done' },
]

/** True once a done task has had its time in the Done column. */
export function isStale(task: Pick<Task, 'status' | 'doneAt'>, now: number, visibleHours: number): boolean {
  return task.status === 'done' && task.doneAt !== undefined && now - task.doneAt >= visibleHours * 3600000
}

/** Tasks the board shows: not archived, and done ones only while fresh. */
export function onBoard<T extends Pick<Task, 'status' | 'doneAt' | 'archived'>>(tasks: T[], now: number, visibleHours: number): T[] {
  return tasks.filter((t) => !t.archived && !isStale(t, now, visibleHours))
}

/** Priority rank is the label's position. No priority sorts last. */
export function rankOf(priorities: Pick<Label, 'id'>[], id: string | undefined): number {
  const i = priorities.findIndex((p) => p.id === id)
  return i < 0 ? priorities.length : i
}

type Sortable = Pick<Task, 'priorityId' | 'deadline' | 'createdAt'>

/** Priority rank (none last), then deadline soonest first (none last), then oldest first. */
export function sortTasks<T extends Sortable>(tasks: T[], priorities: Pick<Label, 'id'>[]): T[] {
  return [...tasks].sort(
    (a, b) =>
      rankOf(priorities, a.priorityId) - rankOf(priorities, b.priorityId) ||
      (a.deadline || '9999').localeCompare(b.deadline || '9999') ||
      a.createdAt - b.createdAt,
  )
}

/** The first `n` to-dos still to be done (to do or ongoing). */
export function topTasks<T extends Sortable & Pick<Task, 'status' | 'archived'>>(tasks: T[], priorities: Pick<Label, 'id'>[], n: number): T[] {
  return sortTasks(tasks.filter((t) => !t.archived && (t.status === 'todo' || t.status === 'ongoing')), priorities).slice(0, n)
}

export interface Group<T> {
  priority: Label | undefined
  tasks: T[]
}

/** Non-empty priority groups in rank order, tasks without a known priority last. */
export function groupByPriority<T extends Sortable>(tasks: T[], priorities: Label[]): Group<T>[] {
  const sorted = sortTasks(tasks, priorities)
  const groups: Group<T>[] = priorities.map((p) => ({ priority: p, tasks: sorted.filter((t) => t.priorityId === p.id) }))
  groups.push({ priority: undefined, tasks: sorted.filter((t) => !priorities.some((p) => p.id === t.priorityId)) })
  return groups.filter((g) => g.tasks.length > 0)
}

/** "medium" if it still exists, otherwise the middle of the user's own list. */
export function defaultPriorityId(active: Pick<Label, 'id'>[]): string | undefined {
  return (active.find((p) => p.id === 'priority-medium') ?? active[Math.floor(active.length / 2)])?.id
}

/** Would moving one more task to ongoing pass the limit? 0 means no limit. */
export function overLimit(ongoingCount: number, limit: number): boolean {
  return limit > 0 && ongoingCount >= limit
}
