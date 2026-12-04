import { differenceInCalendarDays, format, parseISO } from 'date-fns'

export interface Deadline {
  text: string
  passed: boolean
}

/** "in 2 days" / "today" / "passed". Never "overdue". */
export function deadlineInfo(deadline: string, todayKey: string): Deadline {
  const days = differenceInCalendarDays(parseISO(deadline), parseISO(todayKey))
  if (!Number.isFinite(days)) return { text: '', passed: false }
  if (days < 0) return { text: 'passed', passed: true }
  if (days === 0) return { text: 'today', passed: false }
  if (days === 1) return { text: 'tomorrow', passed: false }
  if (days <= 14) return { text: `in ${days} days`, passed: false }
  return { text: format(parseISO(deadline), 'd MMM').toLowerCase(), passed: false }
}
