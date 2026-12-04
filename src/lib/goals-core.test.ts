import { describe, expect, it } from 'vitest'
import { goalProgress, groupByWeek, milestoneProgress, weeksOfMonth, weekTitle } from './goals-core'

const m = (id: string, done = false) => ({ id, goalId: 'g', done })
const t = (milestoneId: string, status: 'todo' | 'done') => ({ milestoneId, status })

describe('progress', () => {
  it('counts done to-dos, or uses the checkbox when there are none', () => {
    expect(milestoneProgress(m('a'), [t('a', 'done'), t('a', 'todo')])).toMatchObject({ ratio: 0.5, complete: false })
    expect(milestoneProgress(m('a'), [])).toMatchObject({ ratio: 0, total: 0, complete: false })
    expect(milestoneProgress(m('a', true), [])).toMatchObject({ ratio: 1, complete: true })
  })
  it('counts done milestones, or uses the checkbox when there are none', () => {
    const tasks = [t('a', 'done')]
    expect(goalProgress({ id: 'g', done: false }, [m('a'), m('b')], tasks)).toMatchObject({ done: 1, total: 2, ratio: 0.5 })
    expect(goalProgress({ id: 'g', done: false }, [], [])).toMatchObject({ ratio: 0, complete: false })
    expect(goalProgress({ id: 'g', done: true }, [m('b')], [])).toMatchObject({ ratio: 1, complete: true })
  })
})

describe('weeks', () => {
  it('lists the weeks of a month', () => {
    expect(weeksOfMonth('2026-12')).toEqual(['2026-W49', '2026-W50', '2026-W51', '2026-W52', '2026-W53'])
    expect(weekTitle('2026-W50')).toBe('week of 7 dec')
  })
  it('groups milestones by week in order', () => {
    const list = [{ week: '2026-W50', createdAt: 2 }, { week: '2026-W49', createdAt: 3 }, { week: '2026-W50', createdAt: 1 }]
    expect(groupByWeek(list).map((g) => [g.week, g.items.map((x) => x.createdAt)])).toEqual([['2026-W49', [3]], ['2026-W50', [1, 2]]])
    expect(groupByWeek([])).toEqual([])
  })
})
