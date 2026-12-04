// Pure v2 -> v3 mapping functions. The Firestore side lives in migrate.ts.
import { DONE_VISIBLE_MS } from './migration'
import { periodRange } from './plans-core'
import { shiftKey } from './dates'
import type { Goal, Milestone, Plan, Task, TinyTodo } from '../types'

export const SEEDED_TINY = ['10-min walk', '3 breaths', '1 song', '5 words', '1 page', '1 minute']
export const SEEDED_MVD = ['10 min of piano', 'drink water + eat properly', 'one tiny task']

export function isSeededTiny(tiny: string | undefined): boolean {
  return !!tiny && SEEDED_TINY.includes(tiny)
}

/** Drop untouched seeded rows from a saved minimum viable day list. Anything ticked or typed stays. null = no change. */
export function cleanMvdTodos(todos: TinyTodo[] | undefined): TinyTodo[] | null {
  if (!todos) return null
  const kept = todos.filter((t) => t.done || !SEEDED_MVD.includes(t.text))
  return kept.length === todos.length ? null : kept
}

/** Tiny to-dos you had written into settings yourself. */
export function ownMvdTexts(texts: string[] | undefined): string[] {
  return (texts ?? []).filter((t) => t.trim() && !SEEDED_MVD.includes(t))
}

export interface PlanMapping {
  goals: Goal[]
  milestones: Milestone[]
  /** day plans become new to-dos */
  tasks: Task[]
  /** to-dos that were under a plan */
  patches: { id: string; data: Partial<Task> }[]
}

/** The month a week belongs to: the month of its fourth day. */
function monthOfWeek(week: string): string {
  return shiftKey(periodRange('week', week).start, 3).slice(0, 7)
}

const optional = (plan: Plan) => ({
  ...(plan.labelId ? { labelId: plan.labelId } : {}),
  ...(plan.note ? { note: plan.note } : {}),
})
const doneFields = (plan: Plan) => ({ done: !!plan.done, ...(plan.doneAt ? { doneAt: plan.doneAt } : {}) })

/** Month plans -> goals, week plans -> milestones under "imported plans", day plans -> dated to-dos. Dropped plans stay behind. */
export function mapPlans(plans: Plan[], tasks: Pick<Task, 'id' | 'planId' | 'goalId' | 'day'>[], now: number): PlanMapping {
  const out: PlanMapping = { goals: [], milestones: [], tasks: [], patches: [] }
  const links = new Map<string, Partial<Task>>()
  const imported = new Set<string>()

  for (const plan of [...plans].sort((a, b) => a.createdAt - b.createdAt)) {
    if (plan.dropped) continue
    const id = `plan-${plan.id}`
    if (plan.horizon === 'month') {
      out.goals.push({ id, title: plan.title, month: plan.period, deadline: plan.deadline, createdAt: plan.createdAt, ...doneFields(plan), ...optional(plan) })
      links.set(plan.id, { goalId: id })
    } else if (plan.horizon === 'week') {
      const month = monthOfWeek(plan.period)
      const goalId = `imported-${month}`
      if (!imported.has(month)) {
        imported.add(month)
        out.goals.push({ id: goalId, title: 'imported plans', month, deadline: periodRange('month', month).end, done: false, createdAt: plan.createdAt })
      }
      out.milestones.push({ id, goalId, title: plan.title, week: plan.period, deadline: plan.deadline, createdAt: plan.createdAt, ...doneFields(plan) })
      links.set(plan.id, { goalId, milestoneId: id })
    } else {
      const doneAt = plan.done ? (plan.doneAt ?? plan.createdAt) : undefined
      out.tasks.push({
        id,
        title: plan.title,
        status: plan.done ? 'done' : 'todo',
        order: plan.createdAt,
        day: plan.period,
        deadline: plan.deadline,
        createdAt: plan.createdAt,
        archived: doneAt !== undefined && now - doneAt > DONE_VISIBLE_MS,
        ...(doneAt ? { doneAt } : {}),
        ...optional(plan),
      })
      links.set(plan.id, { day: plan.period })
    }
  }

  for (const task of tasks) {
    const link = task.planId ? links.get(task.planId) : undefined
    if (link && !task.goalId && !(link.day && task.day)) out.patches.push({ id: task.id, data: link })
  }
  return out
}
