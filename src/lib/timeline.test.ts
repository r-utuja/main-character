import { describe, expect, it } from 'vitest'
import { minutesSinceDayStart, timeFromMinutes } from './dates'
import { dragRange, entryRange, fitRange, freeGaps, leakHour, mergeSlots, minutesByLabel, pieTotals, placeBlock, sessionPieces, snap, snapDown, splitRange, toHours } from './timeline'

const e = (id: string, date: string, start: string, end: string, labelId: string | null = 'a') => ({ id, date, start, end, labelId })

describe('time and minutes', () => {
  it('respects the day start hour', () => {
    expect(minutesSinceDayStart('05:37', 0)).toBe(337)
    expect(minutesSinceDayStart('05:37', 4)).toBe(97)
    expect(minutesSinceDayStart('02:00', 4)).toBe(1320)
    expect(timeFromMinutes(1320, 4)).toBe('02:00')
    expect(timeFromMinutes(1440, 0)).toBe('00:00')
  })
  it('handles a block at 23:45 to 00:00', () => {
    expect(entryRange({ start: '23:45', end: '00:00' }, 0)).toEqual({ start: 1425, end: 1440 })
    expect(entryRange({ start: '03:45', end: '04:00' }, 4)).toEqual({ start: 1425, end: 1440 })
  })
  it('snaps', () => {
    expect(snap(52)).toBe(45)
    expect(snap(53)).toBe(60)
    expect(snapDown(59)).toBe(45)
  })
})

describe('trim to fit', () => {
  const taken = [
    { start: 60, end: 120 },
    { start: 180, end: 240 },
  ]
  it('lets blocks touch end to end', () => {
    expect(fitRange({ start: 120, end: 180 }, taken)).toEqual({ start: 120, end: 180 })
  })
  it('trims against neighbours', () => {
    expect(fitRange({ start: 90, end: 200 }, taken)).toEqual({ start: 120, end: 180 })
  })
  it('refuses a drag fully inside another block', () => {
    expect(fitRange({ start: 75, end: 105 }, taken)).toBeNull()
  })
  it('refuses when under 15 free minutes remain, but allows a short block in open space', () => {
    expect(fitRange({ start: 60, end: 130 }, [{ start: 0, end: 120 }])).toBeNull()
    expect(fitRange({ start: 0, end: 60 }, [{ start: 0, end: 1440 }])).toBeNull()
    expect(fitRange({ start: 300, end: 305 }, [])).toEqual({ start: 300, end: 305 })
  })
  it('lists gaps', () => {
    expect(freeGaps([])).toEqual([{ start: 0, end: 1440 }])
    expect(freeGaps([{ start: 0, end: 1440 }])).toEqual([])
  })
})

describe('days', () => {
  it('splits across the boundary in both directions', () => {
    expect(splitRange('2026-12-04', 1380, 1500)).toEqual([
      { date: '2026-12-04', start: 1380, end: 1440 },
      { date: '2026-12-05', start: 0, end: 60 },
    ])
    expect(splitRange('2026-12-04', -30, 30)).toEqual([
      { date: '2026-12-03', start: 1410, end: 1440 },
      { date: '2026-12-04', start: 0, end: 30 },
    ])
    expect(splitRange('2026-12-04', 1425, 1440)).toHaveLength(1)
  })
  it('places both parts or nothing, ignoring the block being edited', () => {
    const entries = [e('x', '2026-12-05', '00:00', '02:00')]
    expect(placeBlock('2026-12-04', { start: 1380, end: 1500 }, entries, 0)).toBeNull()
    expect(placeBlock('2026-12-04', { start: 1380, end: 1500 }, entries, 0, 'x')).toHaveLength(2)
  })
})

describe('dragging', () => {
  const origin = { start: 60, end: 120 }
  it('draws, moves and resizes in 15 minute steps', () => {
    expect(dragRange('draw', origin, 200, 101)).toEqual({ start: 105, end: 195 })
    expect(dragRange('move', origin, 0, 22)).toEqual({ start: 75, end: 135 })
    expect(dragRange('start', origin, 0, 500)).toEqual({ start: 105, end: 120 })
    expect(dragRange('end', origin, 0, -500)).toEqual({ start: 60, end: 75 })
  })
})

describe('totals', () => {
  it('adds minutes per label and shares', () => {
    const by = minutesByLabel([e('1', 'd', '00:00', '01:30'), e('2', 'd', '02:00', '02:30', 'gone')], 0, new Set(['a']))
    expect(by).toEqual({ a: 90, '': 30 })
    expect(pieTotals(by).map((s) => s.share)).toEqual([0.75, 0.25])
    expect(pieTotals({})).toEqual([])
    expect(toHours(90)).toBe(1.5)
  })
  it('spots a leak hour on three days', () => {
    const leaks = new Set(['leak'])
    const days = ['1', '2', '3'].map((d) => e(d, d, '16:10', '16:50', 'leak'))
    expect(leakHour(days, leaks, 0)).toEqual({ hour: 16, days: 3 })
    expect(leakHour(days.slice(1), leaks, 0)).toBeNull()
    expect(leakHour(days, new Set(), 0)).toBeNull()
  })
})

describe('slot merging', () => {
  it('merges consecutive hours with the same label', () => {
    const out = mergeSlots('2026-12-04', { '9': { labelId: 'a' }, '10': { cat: 'sleep' }, '11': { labelId: 'sleep', label: 'nap' }, '13': { labelId: 'sleep' } }, 0)
    expect(out.map((x) => [x.start, x.end, x.labelId, x.note])).toEqual([
      ['09:00', '10:00', 'a', undefined],
      ['10:00', '12:00', 'sleep', 'nap'],
      ['13:00', '14:00', 'sleep', undefined],
    ])
  })
  it('follows the day start, so late-night hours merge at the end', () => {
    const out = mergeSlots('2026-12-04', { '23': { labelId: 'a' }, '0': { labelId: 'a' }, '3': { labelId: 'a' } }, 4)
    expect(out.map((x) => [x.start, x.end])).toEqual([
      ['23:00', '01:00'],
      ['03:00', '04:00'],
    ])
    expect(mergeSlots('d', {}, 0)).toEqual([])
  })
})

describe('pomodoro blocks', () => {
  it('trims around what is there and skips a day with no room', () => {
    const taken = [e('x', '2026-12-05', '00:00', '00:30')]
    expect(sessionPieces('2026-12-05', { start: 15, end: 60 }, taken, 0)).toEqual([{ date: '2026-12-05', start: 30, end: 60 }])
    expect(sessionPieces('2026-12-05', { start: 0, end: 25 }, taken, 0)).toEqual([])
    expect(sessionPieces('2026-12-05', { start: 1430, end: 1455 }, [], 0)).toEqual([
      { date: '2026-12-05', start: 1430, end: 1440 },
      { date: '2026-12-06', start: 0, end: 15 },
    ])
  })
})
