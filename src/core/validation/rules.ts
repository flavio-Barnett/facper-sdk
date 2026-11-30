import {
  CURRENCIES,
  CUSTOMER_DOCUMENT_TYPES,
  IGV_AFFECTATIONS,
  MAX_DOCUMENT_NUMBER,
  RECEIPT_ANONYMOUS_LIMIT_PEN,
} from '../constants.js'
import { isIsoDate, toLimaDate } from '../date.js'
import { createIssue } from '../issues.js'
import type { Locale, SunatIssue } from '../issues.js'
import { Decimal } from '../money/index.js'
import type { DecimalInput } from '../money/index.js'
import type { SaleKind } from '../types.js'
import { isValidRuc } from './ruc.js'

/**
 * Each rule reads `unknown` values on purpose: JavaScript callers and data from
 * HTTP bodies bypass the types, and a rule must never throw on garbage.
 * Every rule returns all the problems it finds, never just the first.
 */
type Rule<T extends unknown[] = []> = (...args: [...T, Locale]) => SunatIssue[]

const DIGITS = /^\d+$/
const MAX_DECIMALS = 10
const SERIES = /^[A-Z0-9]{3}$/
const UNIT_CODE = /^[A-Z0-9]{1,3}$/
const PRODUCT_CODE = /^\d{8}$/
const DNI = /^\d{8}$/
const FOREIGN_DOCUMENT = /^[A-Za-z0-9]{1,12}$/
const UBIGEO = /^\d{6}$/
const ESTABLISHMENT_CODE = /^\d{4}$/

export type UnknownRecord = Readonly<Record<string, unknown>>

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function includes<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
}

/** Length in Unicode code points, which is how XML Schema counts maxLength. */
function characterCount(text: string): number {
  return Array.from(text).length
}

function hasText(value: unknown, max: number): boolean {
  return typeof value === 'string' && value.trim() !== '' && characterCount(value) <= max
}

function decimalPlaces(text: string): number | undefined {
  const parts = text.split('.')
  const [integerPart = '', fractionPart = ''] = parts
  const isPlain =
    parts.length <= 2 &&
    DIGITS.test(integerPart) &&
    (parts.length === 1 || DIGITS.test(fractionPart))
  return isPlain ? fractionPart.length : undefined
}

function numberDecimalPlaces(value: number): number {
  const [mantissa = '', exponent = '0'] = String(value).split('e')
  const fraction = mantissa.split('.')[1] ?? ''
  return Math.max(0, fraction.length - Number(exponent))
}

/**
 * Parses a quantity or a price. Returns `undefined` unless it is a finite number,
 * or a plain decimal string, greater than zero and with at most 10 decimals.
 */
export function parsePositiveAmount(value: unknown): Decimal | undefined {
  let input: DecimalInput
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || numberDecimalPlaces(value) > MAX_DECIMALS) return undefined
    input = value
  } else if (typeof value === 'string') {
    const places = decimalPlaces(value.trim())
    if (places === undefined || places > MAX_DECIMALS) return undefined
    input = value
  } else {
    return undefined
  }
  const amount = Decimal.from(input)
  return amount.isZero() || amount.isNegative() ? undefined : amount
}

export const checkSeries: Rule<[kind: SaleKind, series: unknown]> = (kind, series, locale) => {
  const prefix = kind === 'invoice' ? 'F' : 'B'
  const isValid =
    typeof series === 'string' && series.startsWith(prefix) && SERIES.test(series.slice(1))
  return isValid ? [] : [createIssue('invalidSeries', 'series', locale)]
}

export const checkNumber: Rule<[number: unknown]> = (number, locale) => {
  const isValid =
    typeof number === 'number' &&
    Number.isInteger(number) &&
    number >= 1 &&
    number <= MAX_DOCUMENT_NUMBER
  return isValid ? [] : [createIssue('invalidNumber', 'number', locale)]
}

export const checkCurrency: Rule<[currency: unknown]> = (currency, locale) =>
  currency === undefined || includes(CURRENCIES, currency)
    ? []
    : [createIssue('invalidCurrency', 'currency', locale)]

export const checkOperationType: Rule<[operationType: unknown]> = (operationType, locale) =>
  operationType === undefined || operationType === '0101'
    ? []
    : [createIssue('invalidOperationType', 'operationType', locale)]

/** The issue date must exist and not be later than `now` in Lima. */
export const checkIssueDate: Rule<[issueDate: unknown, now: Date]> = (issueDate, now, locale) => {
  if (issueDate === undefined) return []
  let date: string
  if (issueDate instanceof Date && !Number.isNaN(issueDate.getTime())) {
    date = toLimaDate(issueDate)
  } else if (typeof issueDate === 'string' && isIsoDate(issueDate)) {
    date = issueDate
  } else {
    return [createIssue('invalidIssueDate', 'issueDate', locale)]
  }
  // ISO dates compare correctly as strings.
  return date > toLimaDate(now) ? [createIssue('futureIssueDate', 'issueDate', locale)] : []
}

export const checkCustomer: Rule<[kind: SaleKind, customer: unknown]> = (
  kind,
  customer,
  locale,
) => {
  if (!isRecord(customer)) return [createIssue('invalidDocumentType', 'customer', locale)]
  const { documentType, documentNumber, legalName } = customer
  if (!includes(CUSTOMER_DOCUMENT_TYPES, documentType)) {
    return [createIssue('invalidDocumentType', 'customer.documentType', locale)]
  }

  const issues: SunatIssue[] = []
  if (kind === 'invoice' && documentType !== 'ruc') {
    issues.push(createIssue('invoiceRequiresRuc', 'customer.documentType', locale))
  }

  const numberField = 'customer.documentNumber'
  switch (documentType) {
    case 'ruc':
      if (!isValidRuc(documentNumber)) issues.push(createIssue('invalidRuc', numberField, locale))
      break
    case 'dni':
      if (typeof documentNumber !== 'string' || !DNI.test(documentNumber)) {
        issues.push(createIssue('invalidDni', numberField, locale))
      }
      break
    case 'ce':
    case 'passport':
      if (typeof documentNumber !== 'string' || !FOREIGN_DOCUMENT.test(documentNumber)) {
        issues.push(createIssue('invalidForeignDocument', numberField, locale))
      }
      break
    case 'none':
      if (documentNumber !== undefined) {
        issues.push(createIssue('unexpectedDocumentNumber', numberField, locale))
      }
      break
  }

  const isNameOptional = documentType === 'none' && legalName === undefined
  if (!isNameOptional && !hasText(legalName, 1500)) {
    issues.push(createIssue('invalidCustomerName', 'customer.legalName', locale))
  }
  return issues
}

function checkItem(item: unknown, field: string, locale: Locale): SunatIssue[] {
  if (!isRecord(item)) return [createIssue('invalidDescription', field, locale)]
  const issues: SunatIssue[] = []
  const { description, quantity, unitCode, code, sunatProductCode, igv, price, priceWithIgv } = item

  if (!hasText(description, 250)) {
    issues.push(createIssue('invalidDescription', `${field}.description`, locale))
  }
  if (parsePositiveAmount(quantity) === undefined) {
    issues.push(createIssue('invalidQuantity', `${field}.quantity`, locale))
  }
  if (unitCode !== undefined && (typeof unitCode !== 'string' || !UNIT_CODE.test(unitCode))) {
    issues.push(createIssue('invalidUnitCode', `${field}.unitCode`, locale))
  }
  if (code !== undefined && !hasText(code, 30)) {
    issues.push(createIssue('invalidItemCode', `${field}.code`, locale))
  }
  if (
    sunatProductCode !== undefined &&
    (typeof sunatProductCode !== 'string' || !PRODUCT_CODE.test(sunatProductCode))
  ) {
    issues.push(createIssue('invalidProductCode', `${field}.sunatProductCode`, locale))
  }
  if (igv !== undefined && !includes(IGV_AFFECTATIONS, igv)) {
    issues.push(createIssue('invalidIgv', `${field}.igv`, locale))
  }

  const hasPrice = price !== undefined
  const hasPriceWithIgv = priceWithIgv !== undefined
  if (hasPrice && hasPriceWithIgv) {
    issues.push(createIssue('priceAmbiguous', `${field}.price`, locale))
  } else if (!hasPrice && !hasPriceWithIgv) {
    issues.push(createIssue('priceMissing', `${field}.price`, locale))
  } else {
    const priceField = hasPrice ? 'price' : 'priceWithIgv'
    if (parsePositiveAmount(hasPrice ? price : priceWithIgv) === undefined) {
      issues.push(createIssue('invalidPrice', `${field}.${priceField}`, locale))
    }
  }
  return issues
}

export const checkItems: Rule<[items: unknown]> = (items, locale) => {
  if (!Array.isArray(items) || items.length === 0) {
    return [createIssue('noItems', 'items', locale)]
  }
  return items.flatMap((item: unknown, index) => checkItem(item, `items[${String(index)}]`, locale))
}

/**
 * A boleta whose total is above S/ 700 must identify the customer.
 * Only PEN is checked: the USD threshold depends on the exchange rate [verificar].
 */
export const checkReceiptCustomer: Rule<[currency: unknown, customer: unknown, total: Decimal]> = (
  currency,
  customer,
  total,
  locale,
) => {
  const isPen = currency === undefined || currency === 'PEN'
  const isAnonymous = isRecord(customer) && customer['documentType'] === 'none'
  const isAboveLimit = total.compare(RECEIPT_ANONYMOUS_LIMIT_PEN) > 0
  return isPen && isAnonymous && isAboveLimit
    ? [createIssue('receiptRequiresId', 'customer.documentType', locale)]
    : []
}

export const checkUbigeo: Rule<[ubigeo: unknown, field: string]> = (ubigeo, field, locale) => {
  const isValid =
    typeof ubigeo === 'string' &&
    UBIGEO.test(ubigeo) &&
    Number(ubigeo.slice(0, 2)) >= 1 &&
    Number(ubigeo.slice(0, 2)) <= 25
  return isValid ? [] : [createIssue('invalidUbigeo', field, locale)]
}

export const checkIssuer: Rule<[issuer: unknown]> = (issuer, locale) => {
  if (!isRecord(issuer)) return [createIssue('invalidRuc', 'issuer.ruc', locale)]
  const { ruc, legalName, address, ubigeo, establishmentCode } = issuer
  const issues: SunatIssue[] = []
  if (!isValidRuc(ruc)) issues.push(createIssue('invalidRuc', 'issuer.ruc', locale))
  if (!hasText(legalName, 1500)) {
    issues.push(createIssue('invalidIssuerName', 'issuer.legalName', locale))
  }
  if (!hasText(address, 200)) {
    issues.push(createIssue('invalidIssuerAddress', 'issuer.address', locale))
  }
  issues.push(...checkUbigeo(ubigeo, 'issuer.ubigeo', locale))
  if (
    establishmentCode !== undefined &&
    (typeof establishmentCode !== 'string' || !ESTABLISHMENT_CODE.test(establishmentCode))
  ) {
    issues.push(createIssue('invalidEstablishmentCode', 'issuer.establishmentCode', locale))
  }
  return issues
}
