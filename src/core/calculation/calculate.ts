import { Decimal } from '../money/index.js'
import type { Amount, IgvAffectation, SaleItem } from '../types.js'

/** IGV 16% plus IPM 2%. The reduced rate for restaurants and hotels arrives in v1. */
export const IGV_RATE = Decimal.from('0.18')

/** Decimals SUNAT allows for unit values and unit prices (format n(12,10)). */
const UNIT_DECIMALS = 10
const AMOUNT_DECIMALS = 2

/** The numbers SUNAT needs for one line, already rounded as they go in the XML. */
export interface LineCalculation {
  readonly affectation: IgvAffectation
  readonly quantity: Decimal
  /** IGV rate applied: 0.18 for `taxed`, 0 otherwise. */
  readonly igvRate: Decimal
  /** Unit value without IGV, up to 10 decimals (cac:Price/cbc:PriceAmount). */
  readonly unitValue: Decimal
  /** Unit price with IGV, up to 10 decimals (cac:PricingReference, type 01). */
  readonly unitPrice: Decimal
  /** Line total without IGV, 2 decimals (cbc:LineExtensionAmount). */
  readonly lineValue: Decimal
  /** IGV of the line, 2 decimals (cac:TaxTotal/cbc:TaxAmount). */
  readonly igv: Decimal
  /** What the customer pays for the line: lineValue + igv. */
  readonly lineTotal: Decimal
}

/** Document totals, all with 2 decimals. */
export interface Totals {
  /** Base of taxed lines (operaciones gravadas). */
  readonly taxed: Decimal
  /** Operaciones exoneradas. */
  readonly exempt: Decimal
  /** Operaciones inafectas. */
  readonly unaffected: Decimal
  /** Exportaciones. */
  readonly export: Decimal
  /** Sum of the IGV of every line. */
  readonly igv: Decimal
  /** Sum of every lineValue (cbc:LineExtensionAmount). */
  readonly lineExtension: Decimal
  /** lineExtension + igv (cbc:TaxInclusiveAmount). */
  readonly taxInclusive: Decimal
  /** What the customer pays (cbc:PayableAmount). No discounts or advances in the MVP. */
  readonly payable: Decimal
}

export interface SaleCalculation {
  readonly lines: readonly LineCalculation[]
  readonly totals: Totals
}

function rateFor(affectation: IgvAffectation): Decimal {
  return affectation === 'taxed' ? IGV_RATE : Decimal.zero()
}

function toDecimal(value: Amount): Decimal {
  return Decimal.from(value)
}

/**
 * Calculates one line.
 *
 * - With `price` (value without IGV) the IGV is added on top:
 *   lineValue = r2(quantity × price), igv = r2(lineValue × rate).
 * - With `priceWithIgv` the amount the customer sees is kept exact:
 *   lineTotal = r2(quantity × priceWithIgv), lineValue = r2(lineTotal / (1 + rate)),
 *   igv = lineTotal − lineValue. A S/ 10.00 product costs S/ 10.00, not S/ 9.99.
 *   The IGV differs from r2(lineValue × rate) by at most one céntimo (ADR 0004).
 */
export function calculateLine(item: SaleItem): LineCalculation {
  const affectation = item.igv ?? 'taxed'
  const rate = rateFor(affectation)
  const factor = rate.add(1)
  const quantity = toDecimal(item.quantity)

  if (item.priceWithIgv !== undefined) {
    const unitPrice = toDecimal(item.priceWithIgv)
    const lineTotal = quantity.mul(unitPrice).round(AMOUNT_DECIMALS)
    const lineValue = lineTotal.div(factor).round(AMOUNT_DECIMALS)
    return {
      affectation,
      quantity,
      igvRate: rate,
      unitValue: unitPrice.div(factor).round(UNIT_DECIMALS),
      unitPrice,
      lineValue,
      igv: lineTotal.sub(lineValue),
      lineTotal,
    }
  }

  const unitValue = toDecimal(item.price)
  const lineValue = quantity.mul(unitValue).round(AMOUNT_DECIMALS)
  const igv = lineValue.mul(rate).round(AMOUNT_DECIMALS)
  return {
    affectation,
    quantity,
    igvRate: rate,
    unitValue,
    unitPrice: unitValue.mul(factor).round(UNIT_DECIMALS),
    lineValue,
    igv,
    lineTotal: lineValue.add(igv),
  }
}

function sumWhere(lines: readonly LineCalculation[], affectation: IgvAffectation): Decimal {
  return Decimal.sum(
    lines.filter((line) => line.affectation === affectation).map((line) => line.lineValue),
  )
}

/** Adds up already calculated lines into document totals. */
export function calculateTotals(lines: readonly LineCalculation[]): Totals {
  const igv = Decimal.sum(lines.map((line) => line.igv))
  const lineExtension = Decimal.sum(lines.map((line) => line.lineValue))
  const taxInclusive = lineExtension.add(igv)
  return {
    taxed: sumWhere(lines, 'taxed'),
    exempt: sumWhere(lines, 'exempt'),
    unaffected: sumWhere(lines, 'unaffected'),
    export: sumWhere(lines, 'export'),
    igv,
    lineExtension,
    taxInclusive,
    payable: taxInclusive,
  }
}

/**
 * Calculates every line and the totals of a sale. Pure and deterministic:
 * the same items always give the same result. Expects input that already
 * passed `validateSale`; it throws on amounts that are not numbers.
 */
export function calculateSale(input: { readonly items: readonly SaleItem[] }): SaleCalculation {
  const lines = input.items.map(calculateLine)
  return { lines, totals: calculateTotals(lines) }
}
