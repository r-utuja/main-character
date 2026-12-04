import { describe, expect, it } from 'vitest'
import { deadlineInfo } from './deadline'
import { SEED_LABELS, labelsOfKind } from './labels-core'
import { defaultPriorityId, groupByPriority, isStale, onBoard, overLimit, sortTasks, topTasks } from './tasks-core'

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
  const t = (id: string, priorityId: string | undefined, createdAt: number, deadline?: string) => ({ id, priorityId, createdAt, deadline, status: 'todo' as const, archived: false })
  const tasks = [t('a', 'priority-low', 0), t('b', undefined, 1), t('c', 'priority-urgent', 2), t('d', 'priority-urgent', 3, '2026-12-09'), t('e', 'priority-urgent', 4, '2026-12-05')]
  it('sorts by rank, then deadline, then age, unknown priority last', () => {
    expect(sortTasks(tasks, priorities).map((x) => x.id)).toEqual(['e', 'd', 'c', 'a', 'b'])
  })
  it('takes the top ones that are not done', () => {
    expect(topTasks([...tasks, { ...t('f', 'priority-urgent', 0, '2026-01-01'), status: 'done' as const }], priorities, 3).map((x) => x.id)).toEqual(['e', 'd', 'c'])
    expect(topTasks([], priorities, 3)).toEqual([])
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
