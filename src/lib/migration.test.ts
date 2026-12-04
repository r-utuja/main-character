import { describe, expect, it } from 'vitest'
import { SEED_LABELS, moneyLabelId, priorityLabelId } from './labels-core'
import { DONE_VISIBLE_MS, actualLabelPatch, big3ToTasks, expenseLabelPatch, habitToRitual, seedLabels, sessionLabelPatch, ticketToTask } from './migration'
import type { Ticket } from '../types'

const NOW = 1_800_000_000_000
const ticket = (over: Partial<Ticket> = {}): Ticket => ({
  id: 'x',
  key: 'COL-1',
  title: 'essay',
  cat: 'college',
  points: 3,
  priority: 'med',
  status: 'todo',
  blocked: false,
  blockedReason: '',
  subtasks: [],
  createdAt: NOW - 1000,
  ...over,
})

describe('seed labels', () => {
  it('has unique ids and the activity, money and priority sets', () => {
    expect(new Set(SEED_LABELS.map((l) => l.id)).size).toBe(SEED_LABELS.length)
    const names = (kind: string) => SEED_LABELS.filter((l) => l.kind === kind).map((l) => l.name)
    expect(names('activity')).toEqual(['college', 'placement', 'exploration', 'startup', 'other', 'sleep', 'leak'])
    expect(names('money')).toHaveLength(7)
    expect(names('priority')).toEqual(['urgent', 'high', 'medium', 'low'])
    expect(SEED_LABELS.filter((l) => l.isLeak).map((l) => l.id)).toEqual(['leak'])
  })
  it('carries weekly budgets over as targets, skipping zero', () => {
    const labels = seedLabels({ college: 20, placement: 0 })
    expect(labels.find((l) => l.id === 'college')?.weeklyTargetHours).toBe(20)
    expect(labels.find((l) => l.id === 'placement')?.weeklyTargetHours).toBeUndefined()
  })
})

describe('v1 to v2 mappings', () => {
  it('maps money categories and priorities, with safe fallbacks', () => {
    expect(moneyLabelId('food & cafés')).toBe('money-food')
    expect(moneyLabelId('study stuff')).toBe('money-study')
    expect(moneyLabelId('mystery')).toBe('money-other')
    expect(moneyLabelId(undefined)).toBe('money-other')
    expect(priorityLabelId('high')).toBe('priority-high')
    expect(priorityLabelId('med')).toBe('priority-medium')
    expect(priorityLabelId(undefined)).toBe('priority-medium')
  })
  it('turns a habit into an every-day ritual with the same id', () => {
    const r = habitToRitual({ id: 'abc', name: 'piano', icon: 'piano', color: '#FF8FB8', tiny: '1 song', order: 2, archived: true })
    expect(r).toMatchObject({ id: 'abc', name: 'piano', days: [1, 2, 3, 4, 5, 6, 7], archived: true })
  })
  it('maps ticket status, priority, category and due date', () => {
    const t = ticketToTask(ticket({ status: 'progress', priority: 'high', due: '2026-12-10' }), 4, NOW)
    expect(t).toMatchObject({ id: 'ticket-x', status: 'ongoing', priorityId: 'priority-high', labelId: 'college', deadline: '2026-12-10', order: 4, archived: false })
    expect(ticketToTask(ticket({ status: 'review' }), 0, NOW).status).toBe('review')
    expect(ticketToTask(ticket(), 0, NOW).status).toBe('todo')
  })
  it('archives only tickets done more than 24h ago', () => {
    expect(ticketToTask(ticket({ status: 'done', doneAt: NOW - DONE_VISIBLE_MS - 1 }), 0, NOW).archived).toBe(true)
    expect(ticketToTask(ticket({ status: 'done', doneAt: NOW - 1000 }), 0, NOW).archived).toBe(false)
  })
  it('keeps subtasks and the blocked reason as a note', () => {
    const t = ticketToTask(ticket({ blocked: true, blockedReason: 'waiting', subtasks: [{ text: 'outline', done: true }] }), 0, NOW)
    expect(t.note).toBe('blocked: waiting\n[x] outline')
    expect(ticketToTask(ticket(), 0, NOW).note).toBeUndefined()
  })
  it('moves only unfinished big 3 tasks that are not already tickets', () => {
    const base = { cat: 'startup' as const, estMin: 30 }
    const day = {
      big3: [
        { id: 'a', title: 'a', done: false, ...base },
        { id: 'b', title: 'b', done: true, ...base },
        { id: 'c', title: 'c', done: false, ticketId: 'x', ...base },
      ],
    }
    const tasks = big3ToTasks(day, new Set(['x']), 5, NOW)
    expect(tasks).toHaveLength(1)
    expect(tasks[0]).toMatchObject({ id: 'big3-a', status: 'todo', labelId: 'startup', order: 5, priorityId: 'priority-medium' })
    expect(big3ToTasks(undefined, new Set(), 0, NOW)).toEqual([])
  })
  it('labels actual slots only, and does nothing the second time', () => {
    expect(actualLabelPatch({ plan: { '9': { cat: 'college' } }, actual: { '10': { cat: 'leak' } } })).toEqual({ actual: { '10': { labelId: 'leak' } } })
    expect(actualLabelPatch({ actual: { '10': { cat: 'leak', labelId: 'leak' } } })).toBeNull()
    expect(actualLabelPatch({})).toBeNull()
  })
  it('labels sessions and expenses once', () => {
    expect(sessionLabelPatch({ cat: 'placement' })).toEqual({ labelId: 'placement' })
    expect(sessionLabelPatch({ cat: 'placement', labelId: 'mine' })).toBeNull()
    expect(expenseLabelPatch({ cat: 'transport' })).toEqual({ labelId: 'money-transport' })
    expect(expenseLabelPatch({ cat: 'transport', labelId: 'mine' })).toBeNull()
  })
})
