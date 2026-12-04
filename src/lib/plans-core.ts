// Pure helpers for day, week ("2026-W49") and month ("2026-12") periods.
import { addDays, addMonths, endOfMonth, format, parseISO, startOfISOWeek } from 'date-fns'
import { isoWeek, shiftKey } from './dates'
import type { Horizon } from '../types'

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


