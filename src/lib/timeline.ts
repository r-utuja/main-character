// Pure timeline logic. Positions are minutes since the day starts (0 to 1440).
import { hourOrder, minutesSinceDayStart, shiftKey, timeFromMinutes } from './dates'
import { slotLabelId } from './slots'
import type { Entry, Slot } from '../types'

export const DAY_MIN = 1440
export const STEP = 15

export interface Range {
  start: number
  end: number
}

export interface Piece extends Range {
  date: string
}

type Timed = Pick<Entry, 'start' | 'end'>

export function snap(min: number, step = STEP): number {
  return Math.round(min / step) * step
}

export function snapDown(min: number, step = STEP): number {
  return Math.floor(min / step) * step
}

/** An end equal to the day start means the very end of the day. */
export function entryRange(e: Timed, dayStartHour: number): Range {
  const start = minutesSinceDayStart(e.start, dayStartHour)
  const end = minutesSinceDayStart(e.end, dayStartHour)
  return { start, end: end > start ? end : DAY_MIN }
}

/** Cut a range running over a day boundary into one piece per day. */
export function splitRange(date: string, start: number, end: number): Piece[] {
  const out: Piece[] = []
  for (let offset = Math.floor(start / DAY_MIN); offset * DAY_MIN < end; offset++) {
    const from = Math.max(0, start - offset * DAY_MIN)
    const to = Math.min(DAY_MIN, end - offset * DAY_MIN)
    if (to > from) out.push({ date: shiftKey(date, offset), start: from, end: to })
  }
  return out
}

/** The free stretches of a day. */
export function freeGaps(taken: Range[]): Range[] {
  const gaps: Range[] = []
  let cursor = 0
  for (const r of [...taken].sort((a, b) => a.start - b.start)) {
    if (r.start > cursor) gaps.push({ start: cursor, end: r.start })
    cursor = Math.max(cursor, r.end)
  }
  if (cursor < DAY_MIN) gaps.push({ start: cursor, end: DAY_MIN })
  return gaps
}

/**
 * Trim a block to the free gap it overlaps most. Neighbours never change.
 * null when under 15 minutes (or under the block's own length, if shorter) would be left.
 */
export function fitRange(wanted: Range, taken: Range[]): Range | null {
  let best: Range | null = null
  for (const gap of freeGaps(taken)) {
    const cut = { start: Math.max(gap.start, wanted.start), end: Math.min(gap.end, wanted.end) }
    if (cut.end > cut.start && (!best || cut.end - cut.start > best.end - best.start)) best = cut
  }
  const needed = Math.min(STEP, wanted.end - wanted.start)
  return best && needed > 0 && best.end - best.start >= needed ? best : null
}

/** Where a block would really land: split by day, each part trimmed. null if any part has no room. */
export function placeBlock(date: string, wanted: Range, entries: (Timed & Pick<Entry, 'id' | 'date'>)[], dayStartHour: number, ignoreId?: string): Piece[] | null {
  const out: Piece[] = []
  for (const piece of splitRange(date, wanted.start, wanted.end)) {
    const taken = entries.filter((e) => e.date === piece.date && e.id !== ignoreId).map((e) => entryRange(e, dayStartHour))
    const fitted = fitRange(piece, taken)
    if (!fitted) return null
    out.push({ date: piece.date, ...fitted })
  }
  return out.length > 0 ? out : null
}

export function pieceTimes(piece: Range, dayStartHour: number): { start: string; end: string } {
  return { start: timeFromMinutes(piece.start, dayStartHour), end: timeFromMinutes(piece.end, dayStartHour) }
}

/** A finished session as blocks: each day's part is trimmed to what is free, or left out. */
export function sessionPieces(date: string, wanted: Range, entries: (Timed & Pick<Entry, 'date'>)[], dayStartHour: number): Piece[] {
  return splitRange(date, wanted.start, wanted.end).flatMap((piece) => {
    const fitted = fitRange(piece, entries.filter((e) => e.date === piece.date).map((e) => entryRange(e, dayStartHour)))
    return fitted ? [{ date: piece.date, ...fitted }] : []
  })
}

export type DragMode = 'draw' | 'move' | 'start' | 'end'

/** The block while it is being dragged, snapped to 15 minutes. `from` and `to` are the pointer's minutes. */
export function dragRange(mode: DragMode, origin: Range, from: number, to: number): Range {
  const clamp = (m: number) => Math.max(0, Math.min(DAY_MIN, m))
  if (mode === 'draw') {
    const a = clamp(snap(Math.min(from, to)))
    const b = clamp(snap(Math.max(from, to)))
    return { start: a, end: b }
  }
  const delta = to - from
  if (mode === 'move') {
    const start = snap(origin.start + delta)
    return { start, end: start + (origin.end - origin.start) }
  }
  if (mode === 'start') return { start: Math.max(0, Math.min(snap(origin.start + delta), origin.end - STEP)), end: origin.end }
  return { start: origin.start, end: Math.min(DAY_MIN, Math.max(snap(origin.end + delta), origin.start + STEP)) }
}

export function durationOf(e: Timed, dayStartHour: number): number {
  const r = entryRange(e, dayStartHour)
  return r.end - r.start
}

/** Minutes per label id; '' collects blocks without a (known) label. */
export function minutesByLabel(entries: (Timed & Pick<Entry, 'labelId'>)[], dayStartHour: number, known?: Set<string>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of entries) {
    const id = e.labelId && (!known || known.has(e.labelId)) ? e.labelId : ''
    out[id] = (out[id] ?? 0) + durationOf(e, dayStartHour)
  }
  return out
}

export interface Slice {
  labelId: string
  minutes: number
  share: number
}

/** Donut slices, biggest first. Untracked time is not part of it. */
export function pieTotals(byLabel: Record<string, number>): Slice[] {
  const total = Object.values(byLabel).reduce((s, n) => s + n, 0)
  if (total <= 0) return []
  return Object.entries(byLabel)
    .filter(([, minutes]) => minutes > 0)
    .map(([labelId, minutes]) => ({ labelId, minutes, share: minutes / total }))
    .sort((a, b) => b.minutes - a.minutes)
}

export function toHours(minutes: number): number {
  return Math.round(minutes / 6) / 10
}

export interface LeakHour {
  /** clock hour */
  hour: number
  days: number
}

/** The clock hour with a leak block (15 minutes or more of it) on the most days, if on at least `minDays`. */
export function leakHour(entries: (Timed & Pick<Entry, 'date' | 'labelId'>)[], leakIds: Set<string>, dayStartHour: number, minDays = 3): LeakHour | null {
  const days = Array.from({ length: 24 }, () => new Set<string>())
  const leaks = entries.filter((e) => e.labelId && leakIds.has(e.labelId))
  for (const e of leaks) {
    const r = entryRange(e, dayStartHour)
    for (let slot = Math.floor(r.start / 60); slot * 60 < r.end; slot++) {
      if (Math.min(r.end, slot * 60 + 60) - Math.max(r.start, slot * 60) >= STEP) days[(slot + dayStartHour) % 24].add(e.date)
    }
  }
  let best: LeakHour | null = null
  days.forEach((set, hour) => {
    if (set.size >= minDays && (!best || set.size > best.days)) best = { hour, days: set.size }
  })
  return best
}

/** v1/v2 hour slots as blocks: each hour is HH:00 to the next, and neighbours with the same label merge. */
export function mergeSlots(date: string, actual: Record<string, Slot>, dayStartHour: number): Entry[] {
  const out: Entry[] = []
  let open: { labelId: string; start: number; end: number; notes: string[] } | null = null
  const close = () => {
    if (!open) return
    const note = open.notes.join(' · ')
    out.push({
      id: `slot-${date}-${open.start}`,
      date,
      ...pieceTimes(open, dayStartHour),
      labelId: open.labelId || null,
      ...(note ? { note } : {}),
      source: 'manual',
    })
    open = null
  }
  hourOrder(dayStartHour).forEach((hour, index) => {
    const slot = actual[String(hour)]
    if (!slot) return close()
    const labelId = slotLabelId(slot) ?? ''
    if (open && open.labelId !== labelId) close()
    open ??= { labelId, start: index * 60, end: index * 60, notes: [] }
    open.end = index * 60 + 60
    if (slot.label && !open.notes.includes(slot.label)) open.notes.push(slot.label)
  })
  close()
  return out
}
