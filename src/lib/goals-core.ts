// Pure helpers for the goal tree: monthly goal, weekly milestones, daily to-dos.
import { addDays, format, parseISO } from 'date-fns'
import { periodFor, periodRange } from './plans-core'
import type { Goal, Milestone, Task } from '../types'

export interface Progress {
  done: number
  total: number
  /** 0 to 1 */
  ratio: number
  complete: boolean
}

function progress(done: number, total: number, ticked: boolean): Progress {
  if (ticked) return { done: total, total, ratio: 1, complete: true }
  if (total === 0) return { done: 0, total: 0, ratio: 0, complete: false }
  return { done, total, ratio: done / total, complete: done === total }
}

/** Done to-dos / all to-dos, or the checkbox. Ticking the milestone completes it either way. */
export function milestoneProgress(m: Pick<Milestone, 'id' | 'done'>, tasks: Pick<Task, 'milestoneId' | 'status'>[]): Progress {
  const mine = tasks.filter((t) => t.milestoneId === m.id)
  return progress(mine.filter((t) => t.status === 'done').length, mine.length, m.done)
}

/** Done milestones / all milestones, or the checkbox. */
export function goalProgress(goal: Pick<Goal, 'id' | 'done'>, milestones: Pick<Milestone, 'id' | 'goalId' | 'done'>[], tasks: Pick<Task, 'milestoneId' | 'status'>[]): Progress {
  const mine = milestones.filter((m) => m.goalId === goal.id)
  return progress(mine.filter((m) => milestoneProgress(m, tasks).complete).length, mine.length, goal.done)
}

/** ISO weeks belonging to a month: those with their Thursday in it. */
export function weeksOfMonth(month: string): string[] {
  const first = parseISO(`${month}-01`)
  const out: string[] = []
  for (let i = 0; i < 31; i++) {
    const day = addDays(first, i)
    if (day.getDay() === 4 && format(day, 'yyyy-MM') === month) out.push(periodFor('week', format(day, 'yyyy-MM-dd'), 1))
  }
  return out
}

/** "week of 8 dec" */
export function weekTitle(week: string): string {
  return `week of ${format(parseISO(periodRange('week', week, 1).start), 'd MMM').toLowerCase()}`
}

export function groupByWeek<T extends Pick<Milestone, 'week' | 'createdAt'>>(milestones: T[]): { week: string; items: T[] }[] {
  const weeks = [...new Set(milestones.map((m) => m.week))].sort()
  return weeks.map((week) => ({ week, items: milestones.filter((m) => m.week === week).sort((a, b) => a.createdAt - b.createdAt) }))
}
