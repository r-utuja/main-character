import { describe, expect, it } from 'vitest'
import { cleanMvdTodos, isSeededTiny, mapPlans, ownMvdTexts } from './migration3'
import type { Plan } from '../types'

const plan = (over: Partial<Plan>): Plan => ({ id: 'p', title: 't', horizon: 'month', period: '2026-12', deadline: '2026-12-31', done: false, createdAt: 1, ...over })

describe('minimum viable day cleanup', () => {
  it('only clears seeded text', () => {
    expect(isSeededTiny('3 breaths')).toBe(true)
    expect(isSeededTiny('4 breaths')).toBe(false)
    expect(isSeededTiny('')).toBe(false)
    expect(cleanMvdTodos([{ id: '1', text: 'one tiny task', done: false }, { id: '2', text: 'call mum', done: false }])).toEqual([{ id: '2', text: 'call mum', done: false }])
    expect(cleanMvdTodos([{ id: '1', text: 'one tiny task', done: true }])).toBeNull()
    expect(cleanMvdTodos(undefined)).toBeNull()
    expect(ownMvdTexts(['one tiny task', 'stretch'])).toEqual(['stretch'])
  })
})

describe('plan mapping', () => {
  it('turns month plans into goals and keeps their to-dos', () => {
    const out = mapPlans([plan({ id: 'm' })], [{ id: 'a', planId: 'm' }], 10)
    expect(out.goals[0]).toMatchObject({ id: 'plan-m', month: '2026-12' })
    expect(out.patches).toEqual([{ id: 'a', data: { goalId: 'plan-m' } }])
  })
  it('puts week plans under one imported goal per month', () => {
    const out = mapPlans([plan({ id: 'w1', horizon: 'week', period: '2026-W49' }), plan({ id: 'w2', horizon: 'week', period: '2026-W50' })], [{ id: 'a', planId: 'w1' }], 10)
    expect(out.goals.map((g) => [g.id, g.title])).toEqual([['imported-2026-12', 'imported plans']])
    expect(out.milestones.map((m) => m.week)).toEqual(['2026-W49', '2026-W50'])
    expect(out.patches[0].data).toEqual({ goalId: 'imported-2026-12', milestoneId: 'plan-w1' })
  })
  it('turns day plans into dated to-dos and skips dropped ones', () => {
    const out = mapPlans([plan({ id: 'd', horizon: 'day', period: '2026-12-04' }), plan({ id: 'x', dropped: true })], [], 10)
    expect(out.tasks[0]).toMatchObject({ id: 'plan-d', day: '2026-12-04', status: 'todo' })
    expect(out.goals).toEqual([])
    expect(mapPlans([], [], 0)).toEqual({ goals: [], milestones: [], tasks: [], patches: [] })
  })
})
