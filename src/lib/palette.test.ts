import { describe, expect, it } from 'vitest'
import { SEED_LABELS } from './labels-core'
import { PALETTE, contrast, textOn } from './palette'

describe('palette', () => {
  it('every swatch and seed label is readable with ink text', () => {
    for (const { color } of [...PALETTE, ...SEED_LABELS]) expect(contrast(color, '#121016')).toBeGreaterThanOrEqual(4.5)
  })
  it('picks light text for dark custom colours', () => {
    expect(textOn('#222244')).toBe('#F3EFE7')
    expect(textOn('#CDF56A')).toBe('#121016')
    expect(textOn('nonsense')).toBe('#121016')
  })
})
