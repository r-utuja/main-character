import { describe, expect, it } from 'vitest'
import { moveId, nextOrder, weeklyTargets } from './labels-core'
import { appliesOn } from './rituals-core'
import { ritualIsUsed, usedLabelIds } from './usage'

describe('label usage', () => {
  it('finds v2 and v1 references', () => {
    const used = usedLabelIds({
      days: [{ actual: { '1': { cat: 'sleep' }, '2': { cat: 'other', labelId: 'custom' } } }],
      tasks: [{ labelId: 'a', priorityId: 'p' }],
      expenses: [{ cat: 'transport' }],
      tickets: [{ cat: 'college', priority: 'low' }],
    })
    for (const id of ['sleep', 'custom', 'a', 'p', 'money-transport', 'college', 'priority-low']) expect(used.has(id)).toBe(true)
    expect(used.has('startup')).toBe(false)
    expect(usedLabelIds({}).size).toBe(0)
  })
  it('knows when a ritual has history', () => {
    expect(ritualIsUsed('r', [{ habits: { r: 'tiny' } }])).toBe(true)
    expect(ritualIsUsed('r', [{}])).toBe(false)
  })
})

describe('ordering, targets and weekdays', () => {
  it('moves an id to another position', () => {
    expect(moveId(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(moveId(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    expect(moveId(['a', 'b'], 'a', 'zzz')).toEqual(['a', 'b'])
  })
  it('puts new items at the end', () => {
    expect(nextOrder([])).toBe(0)
    expect(nextOrder([{ order: 4 }, { order: 1 }])).toBe(5)
  })
  it('reads weekly targets from labels, 0 when missing', () => {
    expect(weeklyTargets([]).college).toBe(0)
  })
  it('applies rituals by weekday', () => {
    expect(appliesOn({ days: [5] }, '2026-12-04')).toBe(true) // a friday
    expect(appliesOn({ days: [1] }, '2026-12-04')).toBe(false)
    expect(appliesOn({}, '2026-12-04')).toBe(true)
  })
})
