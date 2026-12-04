// Pure helpers for daily, weekly and monthly plans.
import { addDays, addMonths, differenceInCalendarDays, endOfMonth, format, parseISO, startOfISOWeek } from 'date-fns'
import { isoWeek, shiftKey } from './dates'
import type { Horizon, Plan, Task } from '../types'

type WeekStart = 0 | 1

/** The period a date belongs to: "2026-12-04", "2026-W49" or "2026-12". */
export function periodFor(horizon: Horizon, key: string, weekStartsOn: WeekStart = 1): string {
  if (horizon === 'day') return key
  if (horizon === 'month') return key.slice(0, 7)
  // a week that starts on Sunday takes the ISO number of the Monday inside it
  return isoWeek(parseISO(weekStartsOn === 0 ? shiftKey(key, 1) : key))
}

/** First and last day key of a period. */
export function periodRange(horizon: Horizon, period: string, weekStartsOn: WeekStart = 1): { start: string; end: string } {
  if (horizon === 'day') return { start: period, end: period }
  if (horizon === 'month') {
    const first = parseISO(`${period}-01`)
    return { start: `${period}-01`, end: format(endOfMonth(first), 'yyyy-MM-dd') }
  }
  const [year, week] = period.split('-W').map(Number)
  const monday = addDays(startOfISOWeek(new Date(year, 0, 4)), (week - 1) * 7)
  const start = format(weekStartsOn === 0 ? addDays(monday, -1) : monday, 'yyyy-MM-dd')
  return { start, end: shiftKey(start, 6) }
}

export function shiftPeriod(horizon: Horizon, period: string, n: number, weekStartsOn: WeekStart = 1): string {
  const { start } = periodRange(horizon, period, weekStartsOn)
  if (horizon === 'day') return shiftKey(start, n)
  if (horizon === 'month') return format(addMonths(parseISO(start), n), 'yyyy-MM')
  return periodFor('week', shiftKey(start, n * 7 + 3), weekStartsOn)
}

export function periodTitle(horizon: Horizon, period: string, todayKey: string, weekStartsOn: WeekStart = 1): string {
  const current = periodFor(horizon, todayKey, weekStartsOn)
  if (period === current) return horizon === 'day' ? 'today' : `this ${horizon}`
  const { start } = periodRange(horizon, period, weekStartsOn)
  if (horizon === 'month') return format(parseISO(start), 'MMMM yyyy').toLowerCase()
  if (horizon === 'week') return `week of ${format(parseISO(start), 'd MMM').toLowerCase()}`
  const days = differenceInCalendarDays(parseISO(period), parseISO(todayKey))
  if (days === 1) return 'tomorrow'
  if (days === -1) return 'yesterday'
  return format(parseISO(period), 'EEE d MMM').toLowerCase()
}

export interface Progress {
  done: number
  total: number
  /** 0 to 1 */
  ratio: number
  complete: boolean
}

/** Done to-dos / all to-dos, or the manual checkbox when the plan has none. */
export function planProgress(plan: Pick<Plan, 'id' | 'done'>, tasks: Pick<Task, 'planId' | 'status'>[]): Progress {
  const mine = tasks.filter((t) => t.planId === plan.id)
  if (mine.length === 0) return { done: 0, total: 0, ratio: plan.done ? 1 : 0, complete: plan.done }
  const done = mine.filter((t) => t.status === 'done').length
  return { done, total: mine.length, ratio: done / mine.length, complete: done === mine.length }
}
