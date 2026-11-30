import { describe, expect, it } from 'vitest'
import { Decimal } from '../money/index.js'
import {
  checkCurrency,
  checkCustomer,
  checkIssueDate,
  checkIssuer,
  checkItems,
  checkNumber,
  checkOperationType,
  checkReceiptCustomer,
  checkSeries,
  checkUbigeo,
  isRecord,
  parsePositiveAmount,
} from './rules.js'

const codes = (issues: { code: string; field?: string }[]): string[] =>
  issues.map((issue) => `${issue.code} ${issue.field ?? ''}`)

const validItem = { description: 'Laptop', quantity: 2, priceWithIgv: 3540 }

describe('isRecord', () => {
  it('accepts plain objects only', () => {
    expect(isRecord({})).toBe(true)
    expect(isRecord([])).toBe(false)
    expect(isRecord(null)).toBe(false)
    expect(isRecord('x')).toBe(false)
  })
})

describe('parsePositiveAmount', () => {
  it.each([
    [1, '1'],
    [0.1, '0.1'],
    ['19.90', '19.9'],
    [' 2.5 ', '2.5'],
    ['0.0000000001', '0.0000000001'],
    [1e-7, '0.0000001'],
    [1.005, '1.005'],
  ])('parses %s', (value, expected) => {
    expect(parsePositiveAmount(value)?.toString()).toBe(expected)
  })

  it.each([
    0,
    -1,
    '0',
    '0.00',
    '-1',
    '+1',
    '1e3',
    '1,5',
    '1.2.3',
    '',
    'abc',
    '0.00000000001',
    1e-11,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    null,
    undefined,
    10n,
    {},
  ])('rejects %s', (value) => {
    expect(parsePositiveAmount(value)).toBeUndefined()
  })
})

describe('checkSeries', () => {
  it.each([
    ['invoice', 'F001'],
    ['invoice', 'FA01'],
    ['invoice', 'FFF1'],
    ['receipt', 'B001'],
    ['receipt', 'BC99'],
  ] as const)('accepts %s %s', (kind, series) => {
    expect(checkSeries(kind, series, 'es')).toEqual([])
  })

  it.each([
    ['invoice', 'B001'],
    ['receipt', 'F001'],
    ['invoice', 'f001'],
    ['invoice', 'F01'],
    ['invoice', 'F0001'],
    ['invoice', 'F-01'],
    ['invoice', ''],
    ['invoice', 1],
    ['receipt', undefined],
  ] as const)('rejects %s %s', (kind, series) => {
    expect(codes(checkSeries(kind, series, 'es'))).toEqual(['FACPER_INVALID_SERIES series'])
  })
})

describe('checkNumber', () => {
  it.each([1, 99_999_999, 42])('accepts %s', (number) => {
    expect(checkNumber(number, 'es')).toEqual([])
  })

  it.each([0, -1, 1.5, 100_000_000, '1', Number.NaN, undefined])('rejects %s', (number) => {
    expect(codes(checkNumber(number, 'es'))).toEqual(['FACPER_INVALID_NUMBER number'])
  })
})

describe('checkCurrency', () => {
  it.each([undefined, 'PEN', 'USD'])('accepts %s', (currency) => {
    expect(checkCurrency(currency, 'es')).toEqual([])
  })

  it.each(['EUR', 'pen', '', 604])('rejects %s', (currency) => {
    expect(codes(checkCurrency(currency, 'es'))).toEqual(['FACPER_INVALID_CURRENCY currency'])
  })
})

describe('checkOperationType', () => {
  it('accepts 0101 or nothing', () => {
    expect(checkOperationType(undefined, 'es')).toEqual([])
    expect(checkOperationType('0101', 'es')).toEqual([])
  })

  it('rejects other operation types', () => {
    expect(codes(checkOperationType('0200', 'es'))).toEqual([
      'FACPER_INVALID_OPERATION_TYPE operationType',
    ])
  })
})

describe('checkIssueDate', () => {
  // 2026-11-30 23:30 in Lima, already 2026-12-01 in UTC
  const now = new Date('2026-12-01T04:30:00Z')

  it.each([undefined, '2026-11-30', '2026-11-01', new Date('2026-12-01T04:00:00Z')])(
    'accepts %s',
    (issueDate) => {
      expect(checkIssueDate(issueDate, now, 'es')).toEqual([])
    },
  )

  it('rejects tomorrow in Lima even when it is already tomorrow in UTC', () => {
    expect(codes(checkIssueDate('2026-12-01', now, 'es'))).toEqual([
      'FACPER_ISSUE_DATE_OUT_OF_RANGE issueDate',
    ])
    expect(codes(checkIssueDate(new Date('2026-12-01T05:00:00Z'), now, 'es'))).toEqual([
      'FACPER_ISSUE_DATE_OUT_OF_RANGE issueDate',
    ])
  })

  it.each(['2026-02-30', '30/11/2026', '', new Date('invalid'), 20261130])(
    'rejects malformed %s',
    (issueDate) => {
      expect(codes(checkIssueDate(issueDate, now, 'es'))).toEqual([
        'FACPER_INVALID_ISSUE_DATE issueDate',
      ])
    },
  )
})

describe('checkCustomer', () => {
  const company = { documentType: 'ruc', documentNumber: '20131312955', legalName: 'SUNAT' }

  it('accepts a company on an invoice', () => {
    expect(checkCustomer('invoice', company, 'es')).toEqual([])
  })

  it.each([
    { documentType: 'dni', documentNumber: '01234567', legalName: 'Ana' },
    { documentType: 'ce', documentNumber: '001234567', legalName: 'Ana' },
    { documentType: 'passport', documentNumber: 'AB1234567', legalName: 'Ana' },
    { documentType: 'none' },
    { documentType: 'none', legalName: 'Clientes varios' },
    company,
  ])('accepts %o on a receipt', (customer) => {
    expect(checkCustomer('receipt', customer, 'es')).toEqual([])
  })

  it('requires a RUC on an invoice', () => {
    const customer = { documentType: 'dni', documentNumber: '01234567', legalName: 'Ana' }
    expect(codes(checkCustomer('invoice', customer, 'es'))).toEqual([
      'FACPER_INVOICE_REQUIRES_RUC customer.documentType',
    ])
  })

  it.each([
    [{ ...company, documentNumber: '20131312954' }, 'FACPER_INVALID_RUC'],
    [
      { documentType: 'dni', documentNumber: '1234567', legalName: 'Ana' },
      'FACPER_INVALID_CUSTOMER',
    ],
    [
      { documentType: 'dni', documentNumber: 12345678, legalName: 'Ana' },
      'FACPER_INVALID_CUSTOMER',
    ],
    [{ documentType: 'ce', documentNumber: 'AB-123', legalName: 'Ana' }, 'FACPER_INVALID_CUSTOMER'],
    [
      { documentType: 'passport', documentNumber: '1234567890123', legalName: 'Ana' },
      'FACPER_INVALID_CUSTOMER',
    ],
    [{ documentType: 'none', documentNumber: '01234567' }, 'FACPER_INVALID_CUSTOMER'],
  ])('rejects the document number of %o', (customer, code) => {
    expect(codes(checkCustomer('receipt', customer, 'es'))).toEqual([
      `${code} customer.documentNumber`,
    ])
  })

  it.each([undefined, '', '   ', 'x'.repeat(1501), 42])('rejects the name %s', (legalName) => {
    expect(codes(checkCustomer('invoice', { ...company, legalName }, 'es'))).toEqual([
      'FACPER_INVALID_CUSTOMER customer.legalName',
    ])
  })

  it('rejects a blank name even without a document', () => {
    expect(codes(checkCustomer('receipt', { documentType: 'none', legalName: ' ' }, 'es'))).toEqual(
      ['FACPER_INVALID_CUSTOMER customer.legalName'],
    )
  })

  it.each([undefined, null, 'SUNAT', { documentType: 'nit' }])(
    'rejects the customer %s',
    (customer) => {
      expect(checkCustomer('invoice', customer, 'es')).toHaveLength(1)
      expect(checkCustomer('invoice', customer, 'es')[0]?.code).toBe('FACPER_INVALID_CUSTOMER')
    },
  )

  it('reports every problem at once', () => {
    const customer = { documentType: 'dni', documentNumber: '1', legalName: '' }
    expect(codes(checkCustomer('invoice', customer, 'es'))).toEqual([
      'FACPER_INVOICE_REQUIRES_RUC customer.documentType',
      'FACPER_INVALID_CUSTOMER customer.documentNumber',
      'FACPER_INVALID_CUSTOMER customer.legalName',
    ])
  })
})

describe('checkItems', () => {
  it('accepts valid lines', () => {
    const items = [
      validItem,
      { description: 'Libro', quantity: '1', price: '50', igv: 'exempt' },
      {
        description: 'Arroz',
        quantity: 2.5,
        price: 4.2,
        unitCode: 'KGM',
        code: 'ARZ-01',
        sunatProductCode: '50221300',
        igv: 'taxed',
      },
    ]
    expect(checkItems(items, 'es')).toEqual([])
  })

  it.each([undefined, [], 'items', {}])('rejects %s as items', (items) => {
    expect(codes(checkItems(items, 'es'))).toEqual(['FACPER_INVALID_ITEM items'])
  })

  it('rejects a line that is not an object', () => {
    expect(codes(checkItems([validItem, null], 'es'))).toEqual(['FACPER_INVALID_ITEM items[1]'])
  })

  it('rejects price and priceWithIgv together', () => {
    expect(codes(checkItems([{ ...validItem, price: 3000 }], 'es'))).toEqual([
      'FACPER_PRICE_AMBIGUOUS items[0].price',
    ])
  })

  it('rejects a line without any price', () => {
    expect(codes(checkItems([{ description: 'Laptop', quantity: 1 }], 'es'))).toEqual([
      'FACPER_PRICE_AMBIGUOUS items[0].price',
    ])
  })

  it.each([
    [{ description: 'x', quantity: 1, price: 0 }, 'items[0].price'],
    [{ description: 'x', quantity: 1, price: -5 }, 'items[0].price'],
    [{ description: 'x', quantity: 1, priceWithIgv: '1,50' }, 'items[0].priceWithIgv'],
    [{ ...validItem, description: '' }, 'items[0].description'],
    [{ ...validItem, description: '   ' }, 'items[0].description'],
    [{ ...validItem, description: 'x'.repeat(251) }, 'items[0].description'],
    [{ ...validItem, quantity: 0 }, 'items[0].quantity'],
    [{ ...validItem, quantity: '1.00000000001' }, 'items[0].quantity'],
    [{ ...validItem, unitCode: 'niu' }, 'items[0].unitCode'],
    [{ ...validItem, unitCode: 'UNIT' }, 'items[0].unitCode'],
    [{ ...validItem, code: '' }, 'items[0].code'],
    [{ ...validItem, code: 'x'.repeat(31) }, 'items[0].code'],
    [{ ...validItem, sunatProductCode: '5022130' }, 'items[0].sunatProductCode'],
    [{ ...validItem, sunatProductCode: 50221300 }, 'items[0].sunatProductCode'],
    [{ ...validItem, igv: 'gravado' }, 'items[0].igv'],
  ])('rejects %o', (item, field) => {
    expect(checkItems([item], 'es').map((issue) => issue.field)).toEqual([field])
  })

  it('counts accented letters and emoji as one character', () => {
    expect(checkItems([{ ...validItem, description: 'ñ'.repeat(250) }], 'es')).toEqual([])
    expect(checkItems([{ ...validItem, description: '📦'.repeat(250) }], 'es')).toEqual([])
  })

  it('reports every problem of every line with its exact field', () => {
    const items = [
      { description: '', quantity: 0, price: 1, priceWithIgv: 1 },
      validItem,
      { description: 'ok', quantity: 1, igv: 'x' },
    ]
    expect(checkItems(items, 'es').map((issue) => issue.field)).toEqual([
      'items[0].description',
      'items[0].quantity',
      'items[0].price',
      'items[2].igv',
      'items[2].price',
    ])
  })
})

describe('checkReceiptCustomer', () => {
  const anonymous = { documentType: 'none' }
  const identified = { documentType: 'dni', documentNumber: '01234567', legalName: 'Ana' }

  it('allows an anonymous receipt up to S/ 700 inclusive', () => {
    expect(checkReceiptCustomer('PEN', anonymous, Decimal.from('700.00'), 'es')).toEqual([])
    expect(checkReceiptCustomer(undefined, anonymous, Decimal.from('699.99'), 'es')).toEqual([])
  })

  it('requires the customer above S/ 700', () => {
    expect(codes(checkReceiptCustomer('PEN', anonymous, Decimal.from('700.01'), 'es'))).toEqual([
      'FACPER_RECEIPT_REQUIRES_ID customer.documentType',
    ])
  })

  it('accepts an identified customer above S/ 700', () => {
    expect(checkReceiptCustomer('PEN', identified, Decimal.from(5000), 'es')).toEqual([])
  })

  it('does not apply the soles limit to USD', () => {
    expect(checkReceiptCustomer('USD', anonymous, Decimal.from(5000), 'es')).toEqual([])
  })
})

describe('checkUbigeo', () => {
  it.each(['150101', '010101', '250101'])('accepts %s', (ubigeo) => {
    expect(checkUbigeo(ubigeo, 'issuer.ubigeo', 'es')).toEqual([])
  })

  it.each(['15010', '1501011', '000101', '260101', 'LIMA01', 150101, undefined])(
    'rejects %s',
    (ubigeo) => {
      expect(codes(checkUbigeo(ubigeo, 'issuer.ubigeo', 'es'))).toEqual([
        'FACPER_INVALID_UBIGEO issuer.ubigeo',
      ])
    },
  )
})

describe('checkIssuer', () => {
  const issuer = {
    ruc: '20000000001',
    legalName: 'EMPRESA DE PRUEBA S.A.C.',
    address: 'AV. LIMA 123',
    ubigeo: '150101',
  }

  it('accepts a valid issuer, with or without establishment code', () => {
    expect(checkIssuer(issuer, 'es')).toEqual([])
    expect(checkIssuer({ ...issuer, establishmentCode: '0001' }, 'es')).toEqual([])
  })

  it('reports every problem at once', () => {
    const broken = {
      ruc: '20000000002',
      legalName: '',
      address: 'x'.repeat(201),
      ubigeo: '15',
      establishmentCode: '1',
    }
    expect(codes(checkIssuer(broken, 'es'))).toEqual([
      'FACPER_INVALID_RUC issuer.ruc',
      'FACPER_INVALID_ISSUER issuer.legalName',
      'FACPER_INVALID_ISSUER issuer.address',
      'FACPER_INVALID_UBIGEO issuer.ubigeo',
      'FACPER_INVALID_ISSUER issuer.establishmentCode',
    ])
  })

  it('rejects an issuer that is not an object', () => {
    expect(codes(checkIssuer(undefined, 'es'))).toEqual(['FACPER_INVALID_RUC issuer.ruc'])
  })
})
