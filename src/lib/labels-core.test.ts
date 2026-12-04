import { describe, expect, it } from 'vitest'
import { moveId, nextOrder } from './labels-core'
import { appliesOn } from './rituals-core'

describe('ordering and weekdays', () => {
  it('moves an id to another position', () => {
    expect(moveId(['a', 'b', 'c'], 'c', 'a')).toEqual(['c', 'a', 'b'])
    expect(moveId(['a', 'b', 'c'], 'a', 'c')).toEqual(['b', 'c', 'a'])
    expect(moveId(['a', 'b'], 'a', 'zzz')).toEqual(['a', 'b'])
  })
  it('puts new items at the end', () => {
    expect(nextOrder([])).toBe(0)
    expect(nextOrder([{ order: 4 }, { order: 1 }])).toBe(5)
  })
  it('applies rituals by weekday', () => {
    expect(appliesOn({ days: [5] }, '2026-12-04')).toBe(true) // a friday
    expect(appliesOn({ days: [1] }, '2026-12-04')).toBe(false)
    expect(appliesOn({}, '2026-12-04')).toBe(true)
  })
})
