import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { Decimal, DECIMAL_SCALE } from './decimal.js'

describe('Decimal.from', () => {
  it.each([
    [0, '0'],
    [1, '1'],
    [-1, '-1'],
    [0.1, '0.1'],
    [1.005, '1.005'],
    [123456789012.99, '123456789012.99'],
    [1e-7, '0.0000001'],
    [1e-11, '0'],
    [5e-11, '0.0000000001'],
    ['12.50', '12.5'],
    ['  7  ', '7'],
    ['+3.25', '3.25'],
    ['-0.000', '0'],
    ['0.12345678905', '0.1234567891'],
    ['0.12345678904', '0.123456789'],
  ] as const)('reads %j as %s', (input, expected) => {
    expect(Decimal.from(input).toString()).toBe(expected)
  })

  it('reads bigints as whole amounts', () => {
    expect(Decimal.from(10n).toString()).toBe('10')
    expect(Decimal.from(-25n).toString()).toBe('-25')
  })

  it('returns the same instance for a Decimal', () => {
    const value = Decimal.from('1.5')
    expect(Decimal.from(value)).toBe(value)
  })

  it.each(['', 'abc', '1,50', '1.2.3', '.5', '5.', '1e3', 'NaN'])(
    'rejects the string %j',
    (input) => {
      expect(() => Decimal.from(input)).toThrow(TypeError)
    },
  )

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rejects the number %s',
    (input) => {
      expect(() => Decimal.from(input)).toThrow(RangeError)
    },
  )
})

describe('arithmetic', () => {
  it('adds without floating point error', () => {
    expect(Decimal.from(0.1).add(0.2).toFixed(2)).toBe('0.30')
    expect(Decimal.from(0.1).add(0.2).equals(0.3)).toBe(true)
  })

  it('subtracts exactly', () => {
    expect(Decimal.from('1.00').sub('0.99').toString()).toBe('0.01')
  })

  it('multiplies exactly', () => {
    expect(Decimal.from('19.99').mul(3).toString()).toBe('59.97')
    expect(Decimal.from('6000').mul('0.18').toString()).toBe('1080')
  })

  it('rounds multiplications beyond the scale half away from zero', () => {
    expect(Decimal.from('0.00001').mul('0.00001').toString()).toBe('0.0000000001')
    expect(Decimal.from('-0.00001').mul('0.00001').toString()).toBe('-0.0000000001')
  })

  it('divides with 10 decimals', () => {
    expect(Decimal.from(3540).div('1.18').toString()).toBe('3000')
    expect(Decimal.from(100).div('1.18').toFixed(DECIMAL_SCALE)).toBe('84.7457627119')
    expect(Decimal.from(1).div(3).toFixed(DECIMAL_SCALE)).toBe('0.3333333333')
    expect(Decimal.from(2).div(3).toFixed(DECIMAL_SCALE)).toBe('0.6666666667')
    expect(Decimal.from(-2).div(3).toFixed(DECIMAL_SCALE)).toBe('-0.6666666667')
    expect(Decimal.from(2).div(-3).toFixed(DECIMAL_SCALE)).toBe('-0.6666666667')
  })

  it('refuses to divide by zero', () => {
    expect(() => Decimal.from(1).div(0)).toThrow(RangeError)
  })

  it('sums a list', () => {
    expect(Decimal.sum(['0.1', 0.2, 0.3, 1n]).toString()).toBe('1.6')
    expect(Decimal.sum([]).isZero()).toBe(true)
  })
})

describe('round', () => {
  // [input, decimals, expected]
  const cases: readonly (readonly [string, number, string])[] = [
    ['1.005', 2, '1.01'],
    ['1.004', 2, '1.00'],
    ['1.015', 2, '1.02'],
    ['1.025', 2, '1.03'],
    ['1.035', 2, '1.04'],
    ['1.045', 2, '1.05'],
    ['1.055', 2, '1.06'],
    ['1.065', 2, '1.07'],
    ['1.075', 2, '1.08'],
    ['1.085', 2, '1.09'],
    ['1.095', 2, '1.10'],
    ['2.675', 2, '2.68'],
    ['8.345', 2, '8.35'],
    ['0.125', 2, '0.13'],
    ['0.135', 2, '0.14'],
    ['0.145', 2, '0.15'],
    ['0.155', 2, '0.16'],
    ['0.165', 2, '0.17'],
    ['0.994', 2, '0.99'],
    ['0.995', 2, '1.00'],
    ['9.995', 2, '10.00'],
    ['99.995', 2, '100.00'],
    ['999999999999.994', 2, '999999999999.99'],
    ['0.0049999999', 2, '0.00'],
    ['0.005', 2, '0.01'],
    ['-0.005', 2, '-0.01'],
    ['-1.005', 2, '-1.01'],
    ['-2.675', 2, '-2.68'],
    ['-0.004', 2, '0.00'],
    ['0.5', 0, '1'],
    ['1.5', 0, '2'],
    ['2.5', 0, '3'],
    ['-0.5', 0, '-1'],
    ['-1.5', 0, '-2'],
    ['-2.5', 0, '-3'],
    ['0.49', 0, '0'],
    ['1.45', 1, '1.5'],
    ['1.44', 1, '1.4'],
    ['-1.45', 1, '-1.5'],
    ['1.0005', 3, '1.001'],
    ['1.00049', 3, '1.000'],
    ['84.7457627119', 2, '84.75'],
    ['84.7457627119', 4, '84.7458'],
    ['84.7457627119', 6, '84.745763'],
    ['84.7457627119', 10, '84.7457627119'],
    ['3000.0000000001', 2, '3000.00'],
    ['1079.995', 2, '1080.00'],
    ['0.01', 2, '0.01'],
    ['12', 2, '12.00'],
    ['0', 2, '0.00'],
  ]

  it.each(cases)('rounds %s to %i decimals as %s', (input, decimals, expected) => {
    expect(Decimal.from(input).round(decimals).toFixed(decimals)).toBe(expected)
  })

  it('handles values that fail with Math.round', () => {
    expect(Math.round(1.005 * 100) / 100).toBe(1) // the bug this type exists to avoid
    expect(Decimal.from(1.005).round(2).toFixed(2)).toBe('1.01')
  })

  it.each([-1, 11, 1.5, Number.NaN])('rejects %s decimals', (decimals) => {
    expect(() => Decimal.from(1).round(decimals)).toThrow(RangeError)
    expect(() => Decimal.from(1).toFixed(decimals)).toThrow(RangeError)
  })
})

describe('comparison and predicates', () => {
  it('compares values', () => {
    expect(Decimal.from('1.50').compare(1.5)).toBe(0)
    expect(Decimal.from(1).compare(2)).toBe(-1)
    expect(Decimal.from(2).compare(1)).toBe(1)
  })

  it('reports sign, zero and integer state', () => {
    expect(Decimal.from('-0.01').isNegative()).toBe(true)
    expect(Decimal.from(0).isNegative()).toBe(false)
    expect(Decimal.zero().isZero()).toBe(true)
    expect(Decimal.from('3.00').isInteger()).toBe(true)
    expect(Decimal.from('3.01').isInteger()).toBe(false)
  })

  it('returns the absolute value', () => {
    expect(Decimal.from('-4.2').abs().toString()).toBe('4.2')
    const positive = Decimal.from('4.2')
    expect(positive.abs()).toBe(positive)
  })
})

describe('formatting', () => {
  it.each([
    ['7130', 2, '7130.00'],
    ['0.5', 2, '0.50'],
    ['-0.5', 2, '-0.50'],
    ['1234.5678', 0, '1235'],
    ['0.0000000001', 10, '0.0000000001'],
    ['-12.3', 3, '-12.300'],
  ] as const)('formats %s with %i decimals as %s', (input, decimals, expected) => {
    expect(Decimal.from(input).toFixed(decimals)).toBe(expected)
  })

  it('drops trailing zeros in toString', () => {
    expect(Decimal.from('2.5000').toString()).toBe('2.5')
    expect(Decimal.from('100').toString()).toBe('100')
    expect(Decimal.from('-0.10').toString()).toBe('-0.1')
  })

  it('converts to number and JSON', () => {
    expect(Decimal.from('12.34').toNumber()).toBe(12.34)
    expect(JSON.stringify({ total: Decimal.from('7130.00') })).toBe('{"total":"7130"}')
  })
})

describe('properties', () => {
  // Any amount up to ±10^12 with the full 10 decimals
  const amount = fc
    .bigInt({ min: -(10n ** 22n), max: 10n ** 22n })
    .map((units) => Decimal.from(units).div(10n ** BigInt(DECIMAL_SCALE)))

  const cents = fc
    .integer({ min: -99_999_999_999_999, max: 99_999_999_999_999 })
    .map((value) => Decimal.from(value).div(100))

  it('a + b - b = a', () => {
    fc.assert(fc.property(amount, amount, (a, b) => a.add(b).sub(b).equals(a)))
  })

  it('addition is commutative and associative', () => {
    fc.assert(
      fc.property(cents, cents, cents, (a, b, c) => {
        return (
          a.add(b).equals(b.add(a)) &&
          a
            .add(b)
            .add(c)
            .equals(a.add(b.add(c)))
        )
      }),
    )
  })

  it('rounding to 2 decimals is idempotent and never moves more than half a cent', () => {
    fc.assert(
      fc.property(amount, (a) => {
        const rounded = a.round(2)
        return rounded.round(2).equals(rounded) && rounded.sub(a).abs().compare('0.005') <= 0
      }),
    )
  })

  it('toString round-trips through Decimal.from', () => {
    fc.assert(fc.property(amount, (a) => Decimal.from(a.toString()).equals(a)))
  })
})
