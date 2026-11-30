import { describe, expect, it } from 'vitest'
import { isIsoDate, toLimaDate } from './date.js'

describe('toLimaDate', () => {
  it('uses UTC-05:00', () => {
    expect(toLimaDate(new Date('2026-12-01T04:59:59Z'))).toBe('2026-11-30')
    expect(toLimaDate(new Date('2026-12-01T05:00:00Z'))).toBe('2026-12-01')
  })

  it('crosses years in Lima time', () => {
    expect(toLimaDate(new Date('2027-01-01T03:00:00Z'))).toBe('2026-12-31')
  })
})

describe('isIsoDate', () => {
  it.each(['2026-11-30', '2024-02-29', '2000-01-01'])('accepts %s', (value) => {
    expect(isIsoDate(value)).toBe(true)
  })

  it.each(['2026-02-30', '2025-02-29', '2026-13-01', '2026-00-10', '2026-1-01', '30/11/2026', ''])(
    'rejects %s',
    (value) => {
      expect(isIsoDate(value)).toBe(false)
    },
  )
})
