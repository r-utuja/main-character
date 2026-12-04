import { describe, expect, it } from 'vitest'
import { periodFor, periodRange, periodTitle, planProgress, shiftPeriod } from './plans-core'

describe('periods', () => {
  it('names day, week and month periods', () => {
    expect(periodFor('day', '2026-12-04')).toBe('2026-12-04')
    expect(periodFor('week', '2026-12-04')).toBe('2026-W49')
    expect(periodFor('month', '2026-12-04')).toBe('2026-12')
  })
  it('handles weeks that start on Sunday', () => {
    expect(periodFor('week', '2026-12-06')).toBe('2026-W49')
    expect(periodFor('week', '2026-12-06', 0)).toBe('2026-W50')
    expect(periodRange('week', '2026-W50', 0)).toEqual({ start: '2026-12-06', end: '2026-12-12' })
  })
  it('gives ranges', () => {
    expect(periodRange('week', '2026-W49')).toEqual({ start: '2026-11-30', end: '2026-12-06' })
    expect(periodRange('month', '2026-02')).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(periodRange('week', '2027-W01').start).toBe('2027-01-04')
  })
  it('moves between periods across year ends', () => {
    expect(shiftPeriod('day', '2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftPeriod('month', '2026-12', 1)).toBe('2027-01')
    expect(shiftPeriod('week', '2026-W53', 1)).toBe('2027-W01')
    expect(shiftPeriod('week', '2026-W50', -1, 0)).toBe('2026-W49')
  })
  it('titles periods in words', () => {
    expect(periodTitle('day', '2026-12-04', '2026-12-04')).toBe('today')
    expect(periodTitle('day', '2026-12-05', '2026-12-04')).toBe('tomorrow')
    expect(periodTitle('week', '2026-W49', '2026-12-04')).toBe('this week')
    expect(periodTitle('month', '2027-01', '2026-12-04')).toBe('january 2027')
  })
})

describe('planProgress', () => {
  const plan = { id: 'p', done: false }
  it('uses the checkbox when there are no to-dos (no divide by zero)', () => {
    expect(planProgress(plan, [])).toEqual({ done: 0, total: 0, ratio: 0, complete: false })
    expect(planProgress({ id: 'p', done: true }, []).ratio).toBe(1)
  })
  it('counts linked to-dos only', () => {
    const tasks = [
      { planId: 'p', status: 'done' as const },
      { planId: 'p', status: 'todo' as const },
      { planId: 'q', status: 'done' as const },
    ]
    expect(planProgress(plan, tasks)).toEqual({ done: 1, total: 2, ratio: 0.5, complete: false })
  })
})
