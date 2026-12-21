import { describe, expect, it } from 'vitest'
import { lessons } from './lessons'
import { sources } from './sources'
import { validateContent } from '../lib/contentValidation'

describe('Qoach curriculum content audit', () => {
  it('ships all 24 complete, linkable lessons without placeholders', () => {
    expect(lessons).toHaveLength(24)
    expect(validateContent(lessons, sources)).toEqual([])
  })
})
