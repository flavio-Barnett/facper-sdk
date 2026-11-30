import type { Currency } from './money/index.js'
import type { CustomerDocumentType, IgvAffectation } from './types.js'

export const CURRENCIES = ['PEN', 'USD'] as const satisfies readonly Currency[]

export const IGV_AFFECTATIONS = [
  'taxed',
  'exempt',
  'unaffected',
  'export',
] as const satisfies readonly IgvAffectation[]

export const CUSTOMER_DOCUMENT_TYPES = [
  'ruc',
  'dni',
  'ce',
  'passport',
  'none',
] as const satisfies readonly CustomerDocumentType[]

/** Above this total (in soles) a boleta must identify the customer. */
export const RECEIPT_ANONYMOUS_LIMIT_PEN = 700

/** Highest correlativo SUNAT accepts (8 digits). */
export const MAX_DOCUMENT_NUMBER = 99_999_999
