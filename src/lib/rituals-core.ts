import { getISODay, parseISO } from 'date-fns'
import type { Ritual } from '../types'

export const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7]

const starter = (id: string, color: string, tiny: string, order: number): Ritual => ({
  id,
  name: id,
  icon: id,
  color,
  tiny,
  days: EVERY_DAY,
  order,
  archived: false,
})

export const STARTER_RITUALS: Ritual[] = [
  starter('move', '#CDF56A', '10-min walk', 0),
  starter('breathe', '#B8A6FF', '3 breaths', 1),
  starter('piano', '#FF8FB8', '1 song', 2),
  starter('language', '#86CBFF', '5 words', 3),
  starter('read', '#FFA36C', '1 page', 4),
]

/** Whether the ritual applies on this YYYY-MM-DD day. */
export function appliesOn(ritual: Partial<Pick<Ritual, 'days'>>, key: string): boolean {
  return (ritual.days ?? EVERY_DAY).includes(getISODay(parseISO(key)))
}
