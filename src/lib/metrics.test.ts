import { describe, expect, it } from 'vitest'
import {
  behindCategory,
  focusedHours,
  leakPattern,
  leakedHours,
  mostBehind,
  peakWindowStart,
  planEqualsReality,
} from './metrics'

const slot = (cat: 'college' | 'leak' | 'sleep' | 'startup') => ({ cat })

describe('planEqualsReality', () => {
  it('is null with nothing to compare (divide by zero)', () => {
    expect(planEqualsReality([])).toBeNull()
    expect(planEqualsReality([{ plan: { '1': slot('college') } }])).toBeNull()
  })
  it('counts only hours where both are set', () => {
    const day = {
      plan: { '9': slot('college'), '10': slot('college'), '11': slot('startup') },
      actual: { '9': slot('college'), '10': slot('leak'), '12': slot('college') },
    }
    expect(planEqualsReality([day])).toBe(0.5)
  })
})

describe('leakedHours / focusedHours', () => {
  it('counts leak slots', () => {
    expect(leakedHours([{ actual: { '1': slot('leak'), '2': slot('college'), '3': slot('leak') } }, {}])).toBe(2)
  })
  it('sums minutes into hours and handles empty', () => {
    expect(focusedHours([{ minutes: 25 }, { minutes: 35 }])).toBe(1)
    expect(focusedHours([])).toBe(0)
  })
})

describe('peakWindowStart', () => {
  const at = (h: number) => ({ start: new Date(2026, 10, 20, h, 10).getTime() })
  it('is null with no sessions', () => {
    expect(peakWindowStart([])).toBeNull()
  })
  it('finds the busiest 3-hour window, wrapping midnight', () => {
    expect(peakWindowStart([at(22), at(23), at(0), at(0), at(10)])).toBe(22)
  })
})

describe('leakPattern', () => {
  const leakAt = (h: number) => ({ actual: { [String(h)]: slot('leak') } })
  it('needs 3 days on the same hour', () => {
    expect(leakPattern([leakAt(16), leakAt(16), leakAt(9)])).toBeNull()
    expect(leakPattern([leakAt(16), leakAt(16), leakAt(16)])).toEqual({ hour: 16, days: 3 })
  })
})

describe('behindCategory / mostBehind', () => {
  const budget = { college: 20, placement: 10 }
  it('stays quiet when more than 2 days remain', () => {
    expect(behindCategory({ college: 0, placement: 0 }, budget, 3)).toBeNull()
  })
  it('fires when over 40% behind with 2 or fewer days left', () => {
    expect(behindCategory({ college: 18, placement: 5 }, budget, 2)).toEqual({ cat: 'placement', shortBy: 5 })
    expect(behindCategory({ college: 18, placement: 7 }, budget, 2)).toBeNull()
  })
  it('ignores zero budgets', () => {
    expect(behindCategory({}, { college: 0 }, 1)).toBeNull()
    expect(mostBehind({}, { college: 0 })).toBeNull()
  })
  it('names the biggest shortfall', () => {
    expect(mostBehind({ college: 14, placement: 6 }, budget)).toEqual({ cat: 'college', shortBy: 6 })
  })
})

import { habitStreak, missedYesterday, planBlocks } from './metrics'

describe('planBlocks', () => {
  const order = Array.from({ length: 24 }, (_, i) => i)
  it('groups consecutive hours with the same cat and label', () => {
    const plan = { '9': { cat: 'college' as const, label: 'study' }, '10': { cat: 'college' as const, label: 'study' }, '12': { cat: 'other' as const } }
    const blocks = planBlocks(plan, order)
    expect(blocks).toHaveLength(2)
    expect(blocks[0].hours).toEqual([9, 10])
  })
  it('handles an empty plan', () => {
    expect(planBlocks({}, order)).toEqual([])
  })
})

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

import { budgetVerdict, categoryTotals, daysLeftInMonth, formatINR, monthGone, safeToSpend, spendNudge, sumAmounts } from './metrics'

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
    const totals = categoryTotals([{ cat: 'food', amount: 2310 }, { cat: 'shopping', amount: 1450 }, { cat: 'transport', amount: 3690 }])
    expect(spendNudge(totals)?.cat).toBe('transport')
    expect(spendNudge({ a: 30, b: 30, c: 40 })?.cat).toBe('c')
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
