import { describe, expect, it } from 'vitest'
import { createIssue, ISSUE_KEYS, LOCAL_ISSUE_CODES } from './issues.js'

describe('createIssue', () => {
  it('writes Spanish by default', () => {
    expect(createIssue('invalidRuc', 'issuer.ruc')).toEqual({
      code: 'FACPER_INVALID_RUC',
      message: 'El RUC no es válido.',
      field: 'issuer.ruc',
      fix: 'Debe tener 11 dígitos, empezar con 10, 15, 16, 17 o 20 y tener el dígito verificador correcto.',
    })
  })

  it('writes English with locale en', () => {
    const issue = createIssue('invalidRuc', 'issuer.ruc', 'en')
    expect(issue.message).toBe('The RUC is not valid.')
    expect(issue.fix).toMatch(/check digit/)
  })
})

describe('messages', () => {
  it.each(ISSUE_KEYS)('%s has a message and a fix in Spanish and English', (key) => {
    const es = createIssue(key, 'field', 'es')
    const en = createIssue(key, 'field', 'en')
    expect(es.message.trim()).not.toBe('')
    expect(es.fix?.trim()).not.toBe('')
    expect(en.message.trim()).not.toBe('')
    expect(en.fix?.trim()).not.toBe('')
    expect(en.message).not.toBe(es.message)
    expect(en.fix).not.toBe(es.fix)
  })
})

describe('LOCAL_ISSUE_CODES', () => {
  it('only contains FACPER_ codes, without duplicates', () => {
    expect(LOCAL_ISSUE_CODES.length).toBeGreaterThan(10)
    expect(new Set(LOCAL_ISSUE_CODES).size).toBe(LOCAL_ISSUE_CODES.length)
    for (const code of LOCAL_ISSUE_CODES) {
      expect(code).toMatch(/^FACPER_[A-Z_]+$/)
    }
  })

  it('covers the codes listed in the specs', () => {
    expect(LOCAL_ISSUE_CODES).toEqual(
      expect.arrayContaining([
        'FACPER_PRICE_AMBIGUOUS',
        'FACPER_INVALID_RUC',
        'FACPER_INVOICE_REQUIRES_RUC',
        'FACPER_INVALID_SERIES',
        'FACPER_INVALID_NUMBER',
        'FACPER_RECEIPT_REQUIRES_ID',
        'FACPER_INVALID_ITEM',
        'FACPER_INVALID_UBIGEO',
        'FACPER_ISSUE_DATE_OUT_OF_RANGE',
      ]),
    )
  })
})
