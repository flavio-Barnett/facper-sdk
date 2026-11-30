import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'

import { amountToWords, MAX_LEGEND_AMOUNT } from './amount-to-words.js'
import { Decimal } from './decimal.js'

const SOLES = ' CON 00/100 SOLES'

describe('amountToWords', () => {
  it.each([
    [0, 'CERO'],
    [1, 'UNO'],
    [9, 'NUEVE'],
    [10, 'DIEZ'],
    [15, 'QUINCE'],
    [16, 'DIECISÉIS'],
    [20, 'VEINTE'],
    [21, 'VEINTIUNO'],
    [22, 'VEINTIDÓS'],
    [29, 'VEINTINUEVE'],
    [30, 'TREINTA'],
    [31, 'TREINTA Y UNO'],
    [45, 'CUARENTA Y CINCO'],
    [99, 'NOVENTA Y NUEVE'],
    [100, 'CIEN'],
    [101, 'CIENTO UNO'],
    [110, 'CIENTO DIEZ'],
    [199, 'CIENTO NOVENTA Y NUEVE'],
    [200, 'DOSCIENTOS'],
    [500, 'QUINIENTOS'],
    [777, 'SETECIENTOS SETENTA Y SIETE'],
    [999, 'NOVECIENTOS NOVENTA Y NUEVE'],
    [1000, 'MIL'],
    [1001, 'MIL UNO'],
    [1100, 'MIL CIEN'],
    [2000, 'DOS MIL'],
    [7130, 'SIETE MIL CIENTO TREINTA'],
    [21_000, 'VEINTIÚN MIL'],
    [31_000, 'TREINTA Y UN MIL'],
    [100_000, 'CIEN MIL'],
    [101_000, 'CIENTO UN MIL'],
    [999_999, 'NOVECIENTOS NOVENTA Y NUEVE MIL NOVECIENTOS NOVENTA Y NUEVE'],
    [1_000_000, 'UN MILLÓN'],
    [1_000_001, 'UN MILLÓN UNO'],
    [1_001_000, 'UN MILLÓN MIL'],
    [2_000_000, 'DOS MILLONES'],
    [21_000_000, 'VEINTIÚN MILLONES'],
    [101_000_000, 'CIENTO UN MILLONES'],
    [1_000_000_000, 'MIL MILLONES'],
    [1_001_000_000, 'MIL UN MILLONES'],
    [21_000_000_000, 'VEINTIÚN MIL MILLONES'],
    [
      999_999_999_999,
      'NOVECIENTOS NOVENTA Y NUEVE MIL NOVECIENTOS NOVENTA Y NUEVE MILLONES NOVECIENTOS NOVENTA Y NUEVE MIL NOVECIENTOS NOVENTA Y NUEVE',
    ],
  ])('spells %i', (amount, words) => {
    expect(amountToWords(amount, 'PEN')).toBe(`${words}${SOLES}`)
  })

  it('writes cents as a fraction of 100', () => {
    expect(amountToWords('118.5', 'PEN')).toBe('CIENTO DIECIOCHO CON 50/100 SOLES')
    expect(amountToWords('0.05', 'PEN')).toBe('CERO CON 05/100 SOLES')
    expect(amountToWords('1.99', 'PEN')).toBe('UNO CON 99/100 SOLES')
  })

  it('rounds to 2 decimals first', () => {
    expect(amountToWords('1.005', 'PEN')).toBe('UNO CON 01/100 SOLES')
    expect(amountToWords('9.995', 'PEN')).toBe('DIEZ CON 00/100 SOLES')
  })

  it('names the currency', () => {
    expect(amountToWords('21000.5', 'USD')).toBe('VEINTIÚN MIL CON 50/100 DÓLARES AMERICANOS')
  })

  it('accepts the maximum amount and rejects anything above it', () => {
    expect(amountToWords(MAX_LEGEND_AMOUNT, 'PEN')).toMatch(/ CON 99\/100 SOLES$/)
    expect(() => amountToWords('1000000000000', 'PEN')).toThrow(RangeError)
  })

  it('rejects negative amounts', () => {
    expect(() => amountToWords('-0.01', 'PEN')).toThrow(RangeError)
  })

  it('always produces upper-case words, a fraction and the currency', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 99_999_999_999_999 }), (cents) => {
        const words = amountToWords(Decimal.from(cents).div(100), 'PEN')
        return /^[A-ZÁÉÍÓÚÑ ]+ CON \d{2}\/100 SOLES$/.test(words) && !words.includes('  ')
      }),
    )
  })
})
