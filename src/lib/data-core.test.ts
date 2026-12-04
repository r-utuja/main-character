import { describe, expect, it } from 'vitest'
import { parseBackup } from './data-core'

describe('parseBackup', () => {
  it('rejects things that are not a backup', () => {
    expect(parseBackup('nope')).toBeNull()
    expect(parseBackup('[]')).toBeNull()
    expect(parseBackup('{}')).toBeNull()
  })
  it('keeps known collections and skips junk', () => {
    const out = parseBackup(JSON.stringify({ user: { name: 'r' }, tasks: { a: { title: 'x' }, 'b/c': {}, d: 3 }, secrets: { z: {} } }))
    expect(out?.user).toEqual({ name: 'r' })
    expect(out?.docs).toEqual([{ collection: 'tasks', id: 'a', data: { title: 'x' } }])
  })
})
