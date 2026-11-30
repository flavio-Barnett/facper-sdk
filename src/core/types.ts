import type { Currency } from './money/index.js'

/** A quantity or an amount. Pass a string (`'19.90'`) to avoid binary floating point entirely. */
export type Amount = number | string

/**
 * How IGV applies to a line (catálogo 07, MVP subset).
 *
 * - `taxed`: gravado, 18% (code 10).
 * - `exempt`: exonerado (code 20).
 * - `unaffected`: inafecto (code 30).
 * - `export`: exportación (code 40).
 */
export type IgvAffectation = 'taxed' | 'exempt' | 'unaffected' | 'export'

/** Which document a sale input becomes: factura (01) or boleta (03). */
export type SaleKind = 'invoice' | 'receipt'

interface SaleItemBase {
  /** What is being sold, 1 to 250 characters. */
  readonly description: string
  /** Greater than 0, up to 10 decimals. */
  readonly quantity: Amount
  /** UN/ECE recommendation 20 code. Defaults to `'NIU'` (unit). */
  readonly unitCode?: string
  /** Your own product code. */
  readonly code?: string
  /** UNSPSC code, 8 digits. */
  readonly sunatProductCode?: string
  /** Defaults to `'taxed'`. */
  readonly igv?: IgvAffectation
}

/**
 * A line of a sale. Give exactly one of `price` (unit value without IGV) or
 * `priceWithIgv` (unit price the customer sees); the type rejects both or neither.
 */
export type SaleItem = SaleItemBase &
  (
    | { readonly price: Amount; readonly priceWithIgv?: never }
    | { readonly priceWithIgv: Amount; readonly price?: never }
  )

/** Identity documents accepted for a customer (catálogo 06, MVP subset). */
export type CustomerDocumentType = 'ruc' | 'dni' | 'ce' | 'passport' | 'none'

/** Who buys. `none` is only valid on a boleta up to S/ 700. */
export type Customer =
  | {
      readonly documentType: Exclude<CustomerDocumentType, 'none'>
      readonly documentNumber: string
      readonly legalName: string
      readonly address?: string
    }
  | {
      readonly documentType: 'none'
      readonly documentNumber?: never
      readonly legalName?: string
      readonly address?: string
    }

/** Input for a factura or a boleta. */
export interface SaleInput {
  /** `F` + 3 characters for a factura, `B` + 3 for a boleta, e.g. `F001`. */
  readonly series: string
  /** 1 to 99999999, without leading zeros. */
  readonly number: number
  /** `YYYY-MM-DD` or a `Date`. Defaults to today in Lima. */
  readonly issueDate?: string | Date
  /** Defaults to `'PEN'`. */
  readonly currency?: Currency
  readonly customer: Customer
  readonly items: readonly SaleItem[]
  /** Tipo de operación (catálogo 51). Only `'0101'` (venta interna) in the MVP. */
  readonly operationType?: '0101'
}

/** The company that issues documents. Comes from the configuration, not from each sale. */
export interface Issuer {
  /** 11 digits with a valid check digit. */
  readonly ruc: string
  /** Razón social. */
  readonly legalName: string
  /** Nombre comercial. */
  readonly tradeName?: string
  /** INEI ubigeo, 6 digits. */
  readonly ubigeo: string
  readonly address: string
  /** Código de establecimiento anexo, 4 digits. Defaults to `'0000'`. */
  readonly establishmentCode?: string
}
