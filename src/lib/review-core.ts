// Pure helpers for the review page.
import { differenceInCalendarDays, getDaysInMonth, parseISO, startOfMonth, addMonths } from 'date-fns'
import { weekRange } from './dates'
import type { DayDoc } from '../types'

export const MOODS = ['#8F87A0', '#9DB0FF', '#6FDCE3', '#CDF56A', '#FFE27A']

/** The mosaic colour for a score on any scale: 1 to 5 mood, 1 to 10 satisfaction. */
export function moodColor(value: number, max = 5): string {
  const i = Math.ceil((value / Math.max(1, max)) * MOODS.length) - 1
  return MOODS[Math.max(0, Math.min(MOODS.length - 1, i))]
}

export interface Win {
  id: string
  text: string
}

/** The wins written down for a day (plus any added by hand before v3). */
export function writtenWins(date: string, day: Pick<DayDoc, 'review' | 'wins'> | undefined): Win[] {
  const today = day?.review?.win?.trim()
  return [...(today ? [{ id: `review:${date}`, text: today }] : []), ...(day?.wins ?? []).map((text, i) => ({ id: `day:${date}:${i}`, text }))]
}

/** Longest run of consecutive keys on which `done` is true. */
export function longestRun(keys: string[], done: (key: string) => boolean): number {
  let best = 0
  let run = 0
  for (const key of keys) {
    run = done(key) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** The key with the highest positive score, or null. */
export function bestKey(keys: string[], score: (key: string) => number): string | null {
  let best: string | null = null
  let top = 0
  for (const key of keys) {
    const s = score(key)
    if (s > top) {
      top = s
      best = key
    }
  }
  return best
}

/** A week's wrapped opens on its last day and stays open. */
export function weekWrappedOpen(today: string, anyDayInWeek: string, weekStartsOn: 0 | 1): boolean {
  return today >= weekRange(anyDayInWeek, weekStartsOn).end
}

/** Calendar cells for "2026-12": leading blanks, then every day key. */
export function monthCells(month: string, weekStartsOn: 0 | 1): (string | null)[] {
  const first = parseISO(`${month}-01`)
  const blanks = (first.getDay() - weekStartsOn + 7) % 7
  const days = Array.from({ length: getDaysInMonth(first) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  return [...new Array<null>(blanks).fill(null), ...days]
}

/** A capsule written in a month opens at midnight on the 1st of the next. */
export function capsuleUnlocksAt(month: string): number {
  return startOfMonth(addMonths(parseISO(`${month}-01`), 1)).getTime()
}

export function countdownText(unlocksAt: number, now: number): string {
  const days = differenceInCalendarDays(unlocksAt, now)
  if (days <= 0) return 'opens any moment'
  return days === 1 ? 'opens tomorrow' : `opens in ${days} days`
}
