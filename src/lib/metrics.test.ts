import { describe, expect, it } from 'vitest'
import { behindTarget, focusedHours, hoursByLabel, hoursOf, peakWindowStart, repeatedLeak, tinyTodosFor, totalHours } from './metrics'
import { weekRange } from './dates'

const slot = (labelId: string) => ({ labelId })
const leaks = new Set(['leak'])

describe('tracked hours', () => {
  it('counts actual hours per label, reading v1 slots too', () => {
    const by = hoursByLabel([{ actual: { '1': slot('leak'), '2': slot('college'), '3': { cat: 'college' } } }, {}])
    expect(by).toEqual({ leak: 1, college: 2 })
    expect(totalHours(by)).toBe(3)
    expect(hoursOf(by, leaks)).toBe(1)
    expect(totalHours(hoursByLabel([]))).toBe(0)
  })
  it('sums minutes into hours and handles empty', () => {
    expect(focusedHours([{ minutes: 25 }, { minutes: 35 }])).toBe(1)
    expect(focusedHours([])).toBe(0)
  })
  it('finds the busiest 3-hour window, wrapping midnight', () => {
    const at = (h: number) => ({ start: new Date(2026, 10, 20, h, 10).getTime() })
    expect(peakWindowStart([])).toBeNull()
    expect(peakWindowStart([at(22), at(23), at(0), at(0), at(10)])).toBe(22)
  })
  it('needs a leak on 3 days at the same hour', () => {
    const leakAt = (h: number) => ({ actual: { [String(h)]: slot('leak') } })
    expect(repeatedLeak([leakAt(16), leakAt(16), leakAt(9)], leaks)).toBeNull()
    expect(repeatedLeak([leakAt(16), leakAt(16), leakAt(16)], leaks)).toEqual({ hour: 16, days: 3 })
    expect(repeatedLeak([leakAt(16), leakAt(16), leakAt(16)], new Set())).toBeNull()
  })
  it('mentions a target only late in the week and well behind', () => {
    const targets = [
      { labelId: 'a', hours: 20 },
      { labelId: 'b', hours: 10 },
      { labelId: 'z', hours: 0 },
    ]
    expect(behindTarget({}, targets, 3)).toBeNull()
    expect(behindTarget({ a: 18, b: 5 }, targets, 2)).toEqual({ labelId: 'b', shortBy: 5 })
    expect(behindTarget({ a: 18, b: 7 }, targets, 2)).toBeNull()
    expect(behindTarget({}, [{ labelId: 'z', hours: 0 }], 0)).toBeNull()
  })
})

describe('minimum viable day', () => {
  it('prefills from settings until the day has its own list', () => {
    expect(tinyTodosFor(undefined, ['water'])).toEqual([{ id: 'default-0', text: 'water', done: false }])
    expect(tinyTodosFor([], ['water'])).toEqual([])
  })
  it('one tiny to-do protects streaks', () => {
    const done = { habits: { h: 'full' as const } }
    const mvd = { mvd: true, mvdTodos: [{ done: true }] }
    expect(habitStreak('h', (o) => [done, mvd, undefined, done][o])).toBe(2)
  })
})

describe('weekRange', () => {
  it('follows the chosen first day', () => {
    expect(weekRange('2026-12-06', 1)).toEqual({ start: '2026-11-30', end: '2026-12-06' })
    expect(weekRange('2026-12-06', 0)).toEqual({ start: '2026-12-06', end: '2026-12-12' })
  })
})

import { habitStreak, missedYesterday } from './metrics'

describe('habitStreak', () => {
  const done = { habits: { h: 'full' as const } }
  const make = (days: Array<typeof done | { mvd?: boolean; habits?: Record<string, 'full' | 'tiny'> } | undefined>) => (o: number) => days[o]
  it('counts consecutive done days; today not done yet does not break it', () => {
    expect(habitStreak('h', make([undefined, done, done, done]))).toBe(3)
    expect(habitStreak('h', make([done, done]))).toBe(2)
  })
  it('forgives a single miss but not two', () => {
    expect(habitStreak('h', make([done, undefined, done, done]))).toBe(3)
    expect(habitStreak('h', make([done, undefined, undefined, done, done]))).toBe(1)
  })
  it('is 0 with no data', () => {
    expect(habitStreak('h', make([]))).toBe(0)
  })
  it('an MVD day with something done protects the streak', () => {
    const mvd = { mvd: true, habits: { other: 'tiny' as const } }
    expect(habitStreak('h', make([done, mvd, undefined, done]))).toBe(2)
  })
})

describe('missedYesterday', () => {
  const done = { habits: { h: 'full' as const } }
  it('is true when a streak existed before a miss yesterday', () => {
    expect(missedYesterday('h', (o) => (o === 1 ? {} : o >= 2 && o < 5 ? done : undefined))).toBe(true)
  })
  it('is false when yesterday was done or there was no streak', () => {
    expect(missedYesterday('h', (o) => (o === 1 ? done : undefined))).toBe(false)
    expect(missedYesterday('h', () => undefined)).toBe(false)
  })
})

import { budgetVerdict, labelTotals, daysLeftInMonth, formatINR, monthGone, safeToSpend, spendNudge, sumAmounts } from './metrics'

describe('money', () => {
  it('formats INR with Indian grouping', () => {
    expect(formatINR(7450)).toBe('₹7,450')
    expect(formatINR(123456)).toBe('₹1,23,456')
    expect(formatINR(0)).toBe('₹0')
    expect(formatINR(Number.NaN)).toBe('₹0')
  })
  it('sums amounts', () => {
    expect(sumAmounts([])).toBe(0)
    expect(sumAmounts([{ amount: 100 }, { amount: 80 }])).toBe(180)
  })
  it('counts days left including today', () => {
    expect(daysLeftInMonth('2026-11-24')).toBe(7)
    expect(daysLeftInMonth('2026-11-30')).toBe(1)
  })
  it('safe to spend divides what is left by days left', () => {
    expect(safeToSpend(10000, 7450, 7)).toBe(364)
    expect(safeToSpend(10000, 12000, 7)).toBe(0)
    expect(safeToSpend(10000, 0, 0)).toBe(0)
  })
  it('verdict compares budget used to month gone', () => {
    expect(budgetVerdict(7450, 10000, monthGone('2026-11-24'))).toBe('on track')
    expect(budgetVerdict(9000, 10000, 0.5)).toBe('running hot')
    expect(budgetVerdict(100, 0, 0.5)).toBe('on track')
  })
  it('nudges when one category passes 30% of the month', () => {
    const totals = labelTotals([{ cat: 'food & cafés', amount: 2310 }, { labelId: 'money-shopping', amount: 1450 }, { labelId: 'money-transport', amount: 3690 }])
    expect(totals['money-food']).toBe(2310)
    expect(spendNudge(totals)?.labelId).toBe('money-transport')
    expect(spendNudge({ a: 30, b: 30, c: 40 })?.labelId).toBe('c')
    expect(spendNudge({ a: 30, b: 30, c: 30, d: 10 })).toBeNull()
    expect(spendNudge({})).toBeNull()
  })
})

describe('rituals with off days', () => {
  const done = { habits: { h: 'full' as const } }
  const make = (days: Array<typeof done | undefined>) => (o: number) => days[o]
  it('skips unscheduled days instead of counting them as misses', () => {
    const scheduled = (o: number) => o !== 1 && o !== 2
    expect(habitStreak('h', make([done, undefined, undefined, done]), scheduled)).toBe(2)
    expect(habitStreak('h', make([done, undefined, undefined, done]))).toBe(1)
  })
  it('looks at the last scheduled day for "save it"', () => {
    const scheduled = (o: number) => o !== 1
    expect(missedYesterday('h', (o) => (o === 2 ? {} : o === 3 ? done : undefined), scheduled)).toBe(true)
    expect(missedYesterday('h', (o) => (o === 2 ? done : undefined), scheduled)).toBe(false)
  })
  it('is calm when a ritual is never scheduled', () => {
    expect(habitStreak('h', () => undefined, () => false)).toBe(0)
    expect(missedYesterday('h', () => undefined, () => false)).toBe(false)
  })
})
