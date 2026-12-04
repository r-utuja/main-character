import { describe, expect, it } from 'vitest'
import { deadlineInfo } from './deadline'
import { SEED_LABELS, labelsOfKind } from './labels-core'
import { byPriority, defaultPriorityId, groupByPriority, isStale, onBoard, overLimit, reorderWithin } from './tasks-core'

const priorities = labelsOfKind(SEED_LABELS, 'priority')
const HOUR = 3600000

describe('done visibility', () => {
  const done = { status: 'done' as const, doneAt: 0, archived: false }
  it('keeps done tasks for the set number of hours', () => {
    expect(isStale(done, 23 * HOUR, 24)).toBe(false)
    expect(isStale(done, 24 * HOUR, 24)).toBe(true)
    expect(isStale({ status: 'todo' }, 99 * HOUR, 24)).toBe(false)
  })
  it('hides archived and stale tasks', () => {
    expect(onBoard([done, { ...done, archived: true }], HOUR, 24)).toEqual([done])
    expect(onBoard([done], 25 * HOUR, 24)).toEqual([])
  })
})

describe('priorities', () => {
  const tasks = [
    { id: 'a', priorityId: 'priority-low', order: 0 },
    { id: 'b', priorityId: undefined, order: 1 },
    { id: 'c', priorityId: 'priority-urgent', order: 2 },
    { id: 'd', priorityId: 'priority-urgent', order: 1 },
  ]
  it('sorts by rank then order, unknown last', () => {
    expect(byPriority(tasks, priorities).map((t) => t.id)).toEqual(['d', 'c', 'a', 'b'])
  })
  it('groups, skipping empty groups', () => {
    expect(groupByPriority(tasks, priorities).map((g) => g.priority?.id)).toEqual(['priority-urgent', 'priority-low', undefined])
    expect(groupByPriority([], priorities)).toEqual([])
  })
  it('picks a calm default priority', () => {
    expect(defaultPriorityId(priorities)).toBe('priority-medium')
    expect(defaultPriorityId([{ id: 'x' }])).toBe('x')
    expect(defaultPriorityId([])).toBeUndefined()
  })
  it('reorders inside a group', () => {
    expect(reorderWithin([{ id: 'c', order: 2 }, { id: 'd', order: 5 }], ['d', 'c'])).toEqual([{ id: 'd', order: 2 }, { id: 'c', order: 3 }])
    expect(reorderWithin([], [])).toEqual([])
  })
  it('only limits ongoing when a limit is set', () => {
    expect(overLimit(9, 0)).toBe(false)
    expect(overLimit(3, 3)).toBe(true)
    expect(overLimit(2, 3)).toBe(false)
  })
})

describe('deadlines', () => {
  it('reads softly', () => {
    expect(deadlineInfo('2026-12-06', '2026-12-04')).toEqual({ text: 'in 2 days', passed: false })
    expect(deadlineInfo('2026-12-04', '2026-12-04').text).toBe('today')
    expect(deadlineInfo('2026-12-05', '2026-12-04').text).toBe('tomorrow')
    expect(deadlineInfo('2026-12-01', '2026-12-04')).toEqual({ text: 'passed', passed: true })
    expect(deadlineInfo('', '2026-12-04')).toEqual({ text: '', passed: false })
  })
})
