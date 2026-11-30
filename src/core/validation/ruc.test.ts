import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { isValidRuc } from './ruc.js'

/** Builds a valid RUC from a prefix and 8 digits, computing the check digit independently. */
function withCheckDigit(firstTen: string): string {
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]
  const sum = weights.reduce(
    (total, weight, index) => total + weight * Number(firstTen.charAt(index)),
    0,
  )
  const digit = (11 - (sum % 11)) % 10
  return `${firstTen}${String(digit)}`
}

describe('isValidRuc', () => {
  // Check digits below were computed by hand with weights 5,4,3,2,7,6,5,4,3,2.
  it.each([
    ['20131312955', 'SUNAT itself'],
    ['20000000001', 'the usual test RUC'],
    ['10000000006', 'prefix 10, natural person'],
    ['15000000008', 'prefix 15'],
    ['16000000004', 'prefix 16, non-domiciled'],
    ['17000000001', 'prefix 17, remainder 11 maps to 1'],
    ['20000000010', 'remainder 10 maps to 0'],
    ['20000000061', 'remainder 11 maps to 1'],
  ])('accepts %s (%s)', (ruc) => {
    expect(isValidRuc(ruc)).toBe(true)
  })

  it.each([
    ['20131312954', 'altered check digit'],
    ['20131312956', 'altered check digit'],
    ['21131312955', 'altered first digit'],
    ['2013131295', 'too short'],
    ['201313129555', 'too long'],
    ['2013131295a', 'letter'],
    [' 20131312955', 'leading space'],
    ['30000000009', 'unknown prefix 30'],
    ['', 'empty'],
  ])('rejects %s (%s)', (ruc) => {
    expect(isValidRuc(ruc)).toBe(false)
  })

  it.each([20131312955, null, undefined, {}, ['20131312955']])(
    'rejects non-strings: %s',
    (value) => {
      expect(isValidRuc(value)).toBe(false)
    },
  )

  it('accepts every RUC built with the right check digit', () => {
    const prefix = fc.constantFrom('10', '15', '16', '17', '20')
    const body = fc.stringMatching(/^\d{8}$/)
    fc.assert(
      fc.property(prefix, body, (p, b) => {
        expect(isValidRuc(withCheckDigit(`${p}${b}`))).toBe(true)
      }),
    )
  })

  it('rejects every RUC whose check digit was changed', () => {
    const prefix = fc.constantFrom('10', '15', '16', '17', '20')
    const body = fc.stringMatching(/^\d{8}$/)
    const shift = fc.integer({ min: 1, max: 9 })
    fc.assert(
      fc.property(prefix, body, shift, (p, b, s) => {
        const valid = withCheckDigit(`${p}${b}`)
        const altered = `${valid.slice(0, 10)}${String((Number(valid.charAt(10)) + s) % 10)}`
        expect(isValidRuc(altered)).toBe(false)
      }),
    )
  })
})
