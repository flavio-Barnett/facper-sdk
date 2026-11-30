import { describe, expect, it } from 'vitest'

import * as money from './index.js'

describe('money module', () => {
  it('exposes the public helpers', () => {
    expect(Object.keys(money).sort()).toEqual([
      'DECIMAL_SCALE',
      'Decimal',
      'MAX_LEGEND_AMOUNT',
      'amountToWords',
    ])
  })
})
