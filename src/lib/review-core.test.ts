import { describe, expect, it } from 'vitest'
import { bestKey, capsuleUnlocksAt, countdownText, longestRun, monthCells, pickPrompts, SEED_PROMPTS, weekWrappedOpen, winsFor, withAnswer } from './review-core'

describe('prompts', () => {
  it('picks different prompts and copes with a small deck', () => {
    expect(SEED_PROMPTS).toHaveLength(30)
    expect(new Set(pickPrompts(SEED_PROMPTS, 3, () => 0)).size).toBe(3)
    expect(pickPrompts(['a'], 3)).toEqual(['a'])
    expect(pickPrompts([], 3)).toEqual([])
  })
  it('replaces or removes an answer', () => {
    expect(withAnswer([{ q: 'a', a: '1' }], 'a', ' 2 ')).toEqual([{ q: 'a', a: '2' }])
    expect(withAnswer([{ q: 'a', a: '1' }], 'a', '')).toEqual([])
  })
})

describe('wins', () => {
  it('collects the day’s finished to-dos and hand-added wins', () => {
    const at = new Date(2026, 11, 4, 15).getTime()
    const tasks = [
      { id: 't', title: 'ship it', status: 'done' as const, doneAt: at },
      { id: 'u', title: 'not yet', status: 'todo' as const },
    ]
    expect(winsFor('2026-12-04', tasks, ['slept']).map((w) => w.id)).toEqual(['task:t', 'day:2026-12-04:0'])
    expect(winsFor('2026-12-03', tasks)).toEqual([])
  })
})

describe('week and month', () => {
  it('finds runs and best days, with nothing to find too', () => {
    expect(longestRun(['a', 'b', 'c', 'd'], (k) => k !== 'b')).toBe(2)
    expect(longestRun([], () => true)).toBe(0)
    expect(bestKey(['a', 'b'], (k) => (k === 'b' ? 2 : 1))).toBe('b')
    expect(bestKey(['a'], () => 0)).toBeNull()
  })
  it('opens a week on its last day', () => {
    expect(weekWrappedOpen('2026-12-05', '2026-12-05', 1)).toBe(false)
    expect(weekWrappedOpen('2026-12-06', '2026-12-06', 1)).toBe(true)
    expect(weekWrappedOpen('2026-12-05', '2026-12-05', 0)).toBe(true)
  })
  it('lays out a month and times the capsule', () => {
    const cells = monthCells('2026-12', 1)
    expect(cells.filter((c) => c === null)).toHaveLength(1)
    expect(cells).toHaveLength(32)
    expect(capsuleUnlocksAt('2026-12')).toBe(new Date(2027, 0, 1).getTime())
    expect(countdownText(capsuleUnlocksAt('2026-12'), new Date(2026, 11, 31, 23).getTime())).toBe('opens tomorrow')
  })
})
