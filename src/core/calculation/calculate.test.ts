import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { Decimal } from '../money/index.js'
import type { SaleItem } from '../types.js'
import { calculateLine, calculateSale, calculateTotals, IGV_RATE } from './index.js'

/** Renders a calculation as plain strings so expectations read like the specs. */
function plain(line: ReturnType<typeof calculateLine>): Record<string, string> {
  return {
    unitValue: line.unitValue.toString(),
    unitPrice: line.unitPrice.toString(),
    lineValue: line.lineValue.toFixed(2),
    igv: line.igv.toFixed(2),
    lineTotal: line.lineTotal.toFixed(2),
  }
}

describe('reference example from the specs', () => {
  const items: SaleItem[] = [
    { description: 'Laptop', quantity: 2, priceWithIgv: 3540 },
    { description: 'Libro', quantity: 1, price: 50, igv: 'exempt' },
  ]

  it('gives 6050.00, 1080.00 and 7130.00', () => {
    const { lines, totals } = calculateSale({ items })
    expect(lines.map(plain)).toEqual([
      {
        unitValue: '3000',
        unitPrice: '3540',
        lineValue: '6000.00',
        igv: '1080.00',
        lineTotal: '7080.00',
      },
      { unitValue: '50', unitPrice: '50', lineValue: '50.00', igv: '0.00', lineTotal: '50.00' },
    ])
    expect(totals.lineExtension.toFixed(2)).toBe('6050.00')
    expect(totals.igv.toFixed(2)).toBe('1080.00')
    expect(totals.payable.toFixed(2)).toBe('7130.00')
    expect(totals.taxed.toFixed(2)).toBe('6000.00')
    expect(totals.exempt.toFixed(2)).toBe('50.00')
  })
})

describe('calculateLine', () => {
  // Each row was calculated by hand. Rounding is half away from zero.
  it.each<[string, SaleItem, Record<string, string>]>([
    [
      'price without IGV',
      { description: 'x', quantity: 3, price: '10.50' },
      {
        unitValue: '10.5',
        unitPrice: '12.39',
        lineValue: '31.50',
        igv: '5.67',
        lineTotal: '37.17',
      },
    ],
    [
      'priceWithIgv keeps S/ 10.00 exact',
      { description: 'x', quantity: 1, priceWithIgv: 10 },
      {
        unitValue: '8.4745762712',
        unitPrice: '10',
        lineValue: '8.47',
        igv: '1.53',
        lineTotal: '10.00',
      },
    ],
    [
      'priceWithIgv with many units',
      { description: 'x', quantity: 7, priceWithIgv: '2.50' },
      {
        unitValue: '2.1186440678',
        unitPrice: '2.5',
        lineValue: '14.83',
        igv: '2.67',
        lineTotal: '17.50',
      },
    ],
    [
      'fractional quantity',
      { description: 'x', quantity: '2.5', price: '4.20', unitCode: 'KGM' },
      { unitValue: '4.2', unitPrice: '4.956', lineValue: '10.50', igv: '1.89', lineTotal: '12.39' },
    ],
    [
      '1.005 rounds up to 1.01 (fails in floating point)',
      { description: 'x', quantity: 1, price: 1.005, igv: 'exempt' },
      { unitValue: '1.005', unitPrice: '1.005', lineValue: '1.01', igv: '0.00', lineTotal: '1.01' },
    ],
    [
      'a base of 0.125 rounds half up to 0.13',
      // 0.13 × 0.18 = 0.0234 → 0.02
      { description: 'x', quantity: 1, price: '0.125' },
      {
        unitValue: '0.125',
        unitPrice: '0.1475',
        lineValue: '0.13',
        igv: '0.02',
        lineTotal: '0.15',
      },
    ],
    [
      '0.1 + 0.2 style amounts stay exact',
      { description: 'x', quantity: 3, price: 0.1 },
      { unitValue: '0.1', unitPrice: '0.118', lineValue: '0.30', igv: '0.05', lineTotal: '0.35' },
    ],
    [
      'unaffected',
      { description: 'x', quantity: 2, price: 15, igv: 'unaffected' },
      { unitValue: '15', unitPrice: '15', lineValue: '30.00', igv: '0.00', lineTotal: '30.00' },
    ],
    [
      'export with priceWithIgv has no IGV to remove',
      { description: 'x', quantity: 4, priceWithIgv: '99.99', igv: 'export' },
      {
        unitValue: '99.99',
        unitPrice: '99.99',
        lineValue: '399.96',
        igv: '0.00',
        lineTotal: '399.96',
      },
    ],
  ])('%s', (_name, item, expected) => {
    expect(plain(calculateLine(item))).toEqual(expected)
  })

  it('defaults to taxed at 18%', () => {
    const line = calculateLine({ description: 'x', quantity: 1, price: 100 })
    expect(line.affectation).toBe('taxed')
    expect(line.igvRate.equals(IGV_RATE)).toBe(true)
    expect(line.igv.toFixed(2)).toBe('18.00')
  })

  it('applies rate 0 to every non-taxed affectation', () => {
    for (const igv of ['exempt', 'unaffected', 'export'] as const) {
      expect(calculateLine({ description: 'x', quantity: 1, price: 1, igv }).igvRate.isZero()).toBe(
        true,
      )
    }
  })
})

describe('calculateTotals', () => {
  it('returns zeros for no lines', () => {
    const totals = calculateTotals([])
    expect(Object.values(totals).every((value: Decimal) => value.isZero())).toBe(true)
  })

  it('splits the base by affectation', () => {
    const { totals } = calculateSale({
      items: [
        { description: 'a', quantity: 1, price: 100 },
        { description: 'b', quantity: 1, price: 20, igv: 'exempt' },
        { description: 'c', quantity: 1, price: 30, igv: 'unaffected' },
        { description: 'd', quantity: 1, price: 40, igv: 'export' },
      ],
    })
    expect(totals.taxed.toFixed(2)).toBe('100.00')
    expect(totals.exempt.toFixed(2)).toBe('20.00')
    expect(totals.unaffected.toFixed(2)).toBe('30.00')
    expect(totals.export.toFixed(2)).toBe('40.00')
    expect(totals.igv.toFixed(2)).toBe('18.00')
    expect(totals.lineExtension.toFixed(2)).toBe('190.00')
    expect(totals.payable.toFixed(2)).toBe('208.00')
  })
})

const amount = (max: number) => fc.integer({ min: 1, max }).map((cents) => (cents / 100).toFixed(2))
const quantity = fc.integer({ min: 1, max: 100_000 }).map((n) => (n / 1000).toString())
const affectation = fc.constantFrom('taxed', 'exempt', 'unaffected', 'export' as const)
const item: fc.Arbitrary<SaleItem> = fc.oneof(
  fc.record({ quantity, price: amount(1_000_000), igv: affectation }).map((i) => ({
    description: 'x',
    ...i,
  })),
  fc.record({ quantity, priceWithIgv: amount(1_000_000), igv: affectation }).map((i) => ({
    description: 'x',
    ...i,
  })),
)

describe('properties', () => {
  it('total = sum of line values + IGV, and every amount has 2 decimals', () => {
    fc.assert(
      fc.property(fc.array(item, { minLength: 1, maxLength: 30 }), (items) => {
        const { lines, totals } = calculateSale({ items })
        expect(totals.payable.equals(totals.lineExtension.add(totals.igv))).toBe(true)
        expect(
          totals.lineExtension.equals(
            totals.taxed.add(totals.exempt).add(totals.unaffected).add(totals.export),
          ),
        ).toBe(true)
        expect(totals.payable.equals(Decimal.sum(lines.map((l) => l.lineTotal)))).toBe(true)
        for (const line of lines) {
          for (const value of [line.lineValue, line.igv, line.lineTotal]) {
            expect(value.equals(value.round(2))).toBe(true)
          }
        }
      }),
    )
  })

  it('with priceWithIgv the line total is exactly quantity × price, rounded', () => {
    fc.assert(
      fc.property(quantity, amount(1_000_000), affectation, (q, p, igv) => {
        const line = calculateLine({ description: 'x', quantity: q, priceWithIgv: p, igv })
        expect(line.lineTotal.equals(Decimal.from(q).mul(p).round(2))).toBe(true)
      }),
    )
  })

  it('line IGV is within one céntimo of lineValue × 18%', () => {
    fc.assert(
      fc.property(item, (i) => {
        const line = calculateLine(i)
        const expected = line.lineValue.mul(line.igvRate).round(2)
        expect(line.igv.sub(expected).abs().compare('0.01')).toBeLessThanOrEqual(0)
      }),
    )
  })

  it('is deterministic', () => {
    fc.assert(
      fc.property(fc.array(item, { minLength: 1, maxLength: 10 }), (items) => {
        expect(JSON.stringify(calculateSale({ items }))).toBe(
          JSON.stringify(calculateSale({ items })),
        )
      }),
    )
  })
})
