import { describe, expect, it } from 'vitest'
import { bestKey, capsuleUnlocksAt, countdownText, longestRun, moodColor, MOODS, monthCells, weekWrappedOpen, writtenWins } from './review-core'

describe('wins and colours', () => {
  it('reads the written win and older hand-added ones', () => {
    expect(writtenWins('2026-12-04', { review: { win: ' shipped ' }, wins: ['slept'] })).toEqual([
      { id: 'review:2026-12-04', text: 'shipped' },
      { id: 'day:2026-12-04:0', text: 'slept' },
    ])
    expect(writtenWins('2026-12-04', undefined)).toEqual([])
    expect(writtenWins('2026-12-04', { review: { win: '  ' } })).toEqual([])
  })
  it('spreads both scales over the same colours', () => {
    expect(moodColor(1)).toBe(MOODS[0])
    expect(moodColor(5)).toBe(MOODS[4])
    expect(moodColor(10, 10)).toBe(MOODS[4])
    expect(moodColor(1, 10)).toBe(MOODS[0])
    expect(moodColor(3, 0)).toBe(MOODS[4])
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
