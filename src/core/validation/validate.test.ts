import { describe, expect, it } from 'vitest'
import { Decimal } from '../money/index.js'
import type { Issuer, SaleInput } from '../types.js'
import { isValidRuc, validateIssuer, validateSale } from './index.js'

const now = new Date('2026-11-30T17:00:00Z')

const invoice: SaleInput = {
  series: 'F001',
  number: 1,
  issueDate: '2026-11-30',
  currency: 'PEN',
  customer: { documentType: 'ruc', documentNumber: '20131312955', legalName: 'SUNAT' },
  items: [
    { description: 'Laptop', quantity: 2, priceWithIgv: 3540 },
    { description: 'Libro', quantity: 1, price: 50, igv: 'exempt' },
  ],
}

const issuer: Issuer = {
  ruc: '20000000001',
  legalName: 'EMPRESA DE PRUEBA S.A.C.',
  address: 'AV. LIMA 123',
  ubigeo: '150101',
}

describe('validateSale', () => {
  it('accepts the reference invoice from the specs', () => {
    expect(validateSale('invoice', invoice, { now })).toEqual([])
  })

  it('accepts an anonymous receipt with defaults', () => {
    const receipt: SaleInput = {
      series: 'B001',
      number: 7,
      customer: { documentType: 'none' },
      items: [{ description: 'Café', quantity: 1, priceWithIgv: '8.50' }],
    }
    expect(validateSale('receipt', receipt, { now, total: Decimal.from('8.50') })).toEqual([])
  })

  it('returns every problem at once, each with its exact field', () => {
    const broken = {
      series: 'B001',
      number: 0,
      issueDate: '2026-12-25',
      currency: 'EUR',
      operationType: '0200',
      customer: { documentType: 'dni', documentNumber: '123', legalName: 'Ana' },
      items: [{ description: 'Laptop', quantity: -1, price: 1, priceWithIgv: 1.18 }],
    } as unknown as SaleInput

    expect(validateSale('invoice', broken, { now }).map((issue) => issue.field)).toEqual([
      'series',
      'number',
      'issueDate',
      'currency',
      'operationType',
      'customer.documentType',
      'customer.documentNumber',
      'items[0].quantity',
      'items[0].price',
    ])
  })

  it('applies the S/ 700 rule to receipts only when the total is known', () => {
    const receipt: SaleInput = { ...invoice, series: 'B001', customer: { documentType: 'none' } }
    expect(validateSale('receipt', receipt, { now })).toEqual([])
    expect(
      validateSale('receipt', receipt, { now, total: Decimal.from('7130') }).map((i) => i.code),
    ).toEqual(['FACPER_RECEIPT_REQUIRES_ID'])
  })

  it('does not apply the receipt rule to invoices', () => {
    expect(validateSale('invoice', invoice, { now, total: Decimal.from('7130') })).toEqual([])
  })

  it('writes messages in English with locale en', () => {
    const [issue] = validateSale('invoice', { ...invoice, number: 0 }, { now, locale: 'en' })
    expect(issue?.message).toBe('The number must be an integer between 1 and 99999999.')
  })

  it.each([null, undefined, 'F001-1', 42, []])('never throws on %s', (garbage) => {
    const issues = validateSale('invoice', garbage as unknown as SaleInput, { now })
    expect(issues.length).toBeGreaterThan(0)
  })

  it('does not mutate the input', () => {
    const frozen = structuredClone(invoice)
    validateSale('invoice', frozen, { now })
    expect(frozen).toEqual(invoice)
  })
})

describe('validateIssuer', () => {
  it('accepts a valid issuer', () => {
    expect(validateIssuer(issuer)).toEqual([])
  })

  it('reports problems in the requested locale', () => {
    const [issue] = validateIssuer({ ...issuer, ubigeo: '99' }, 'en')
    expect(issue).toMatchObject({ code: 'FACPER_INVALID_UBIGEO', field: 'issuer.ubigeo' })
    expect(issue?.message).toMatch(/6 digits/)
  })
})

describe('isValidRuc export', () => {
  it('is re-exported from the validation entry point', () => {
    expect(isValidRuc('20131312955')).toBe(true)
  })
})
