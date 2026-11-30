import type { Locale, SunatIssue } from '../issues.js'
import type { Decimal } from '../money/index.js'
import type { Issuer, SaleInput, SaleKind } from '../types.js'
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
  isRecord,
} from './rules.js'

export interface SaleValidationContext {
  /** Reference instant for date checks. Passed in so validation stays pure. */
  readonly now: Date
  /** Document total, once calculated. Enables the S/ 700 boleta rule. */
  readonly total?: Decimal
  /** Language of messages. Defaults to `'es'`. */
  readonly locale?: Locale
}

/**
 * Checks a factura or boleta before anything is built or sent, and returns every
 * problem found (an empty array means valid). It never throws, even on input
 * that ignores the types.
 */
export function validateSale(
  kind: SaleKind,
  input: SaleInput,
  context: SaleValidationContext,
): SunatIssue[] {
  const locale = context.locale ?? 'es'
  const raw: unknown = input
  if (!isRecord(raw)) return checkItems(undefined, locale)

  const issues = [
    ...checkSeries(kind, raw['series'], locale),
    ...checkNumber(raw['number'], locale),
    ...checkIssueDate(raw['issueDate'], context.now, locale),
    ...checkCurrency(raw['currency'], locale),
    ...checkOperationType(raw['operationType'], locale),
    ...checkCustomer(kind, raw['customer'], locale),
    ...checkItems(raw['items'], locale),
  ]
  if (kind === 'receipt' && context.total !== undefined) {
    issues.push(...checkReceiptCustomer(raw['currency'], raw['customer'], context.total, locale))
  }
  return issues
}

/** Checks the issuer data from the configuration. Returns every problem found. */
export function validateIssuer(issuer: Issuer, locale: Locale = 'es'): SunatIssue[] {
  return checkIssuer(issuer, locale)
}
