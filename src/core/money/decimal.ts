/**
 * Number of decimal places kept internally.
 *
 * SUNAT's XML guides allow up to 10 decimals for unit values and prices
 * (format n(12,10)), so every amount is stored as an integer count of
 * 10^-10 units. Ten decimals are enough to keep `priceWithIgv / 1.18`
 * precise before the final rounding to 2 decimals.
 */
export const DECIMAL_SCALE = 10

const SCALE_FACTOR = 10n ** BigInt(DECIMAL_SCALE)
const DIGITS = /^\d+$/

/** Values accepted wherever a {@link Decimal} is expected. */
export type DecimalInput = Decimal | number | string | bigint

/**
 * Divides two integers and rounds half away from zero
 * (1.5 → 2, 2.5 → 3, -1.5 → -2), the rounding used for money in Peru.
 */
function divideRounded(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator
  const remainder = numerator % denominator
  if (remainder === 0n) return quotient
  const isNegative = numerator < 0n !== denominator < 0n
  const absRemainder = remainder < 0n ? -remainder : remainder
  const absDenominator = denominator < 0n ? -denominator : denominator
  if (absRemainder * 2n >= absDenominator) {
    return isNegative ? quotient - 1n : quotient + 1n
  }
  return quotient
}

function parseString(text: string): bigint {
  const trimmed = text.trim()
  const sign = trimmed.startsWith('-') ? -1n : 1n
  const unsigned = trimmed.startsWith('-') || trimmed.startsWith('+') ? trimmed.slice(1) : trimmed
  const parts = unsigned.split('.')
  const [integerPart = '', fractionPart = ''] = parts
  const isValid =
    parts.length <= 2 &&
    DIGITS.test(integerPart) &&
    (parts.length === 1 || DIGITS.test(fractionPart))
  if (!isValid) {
    throw new TypeError(`Invalid decimal: "${text}"`)
  }
  const digits = BigInt(integerPart + fractionPart)
  return sign * divideRounded(digits * SCALE_FACTOR, 10n ** BigInt(fractionPart.length))
}

function parseNumber(value: number): bigint {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Invalid decimal: ${String(value)}`)
  }
  // String(value) gives the shortest text that round-trips, so 1.005 stays "1.005"
  // instead of its binary approximation 1.00499999999999989...
  const text = String(value)
  return text.includes('e') ? parseString(value.toFixed(20)) : parseString(text)
}

/**
 * An exact decimal amount with {@link DECIMAL_SCALE} decimal places.
 *
 * JavaScript numbers cannot represent most decimal fractions exactly
 * (`0.1 + 0.2 !== 0.3`), which breaks tax totals. `Decimal` stores amounts
 * as scaled integers and only rounds when asked to.
 *
 * Instances are immutable: every operation returns a new `Decimal`.
 *
 * @example
 * Decimal.from('0.1').add('0.2').toFixed(2) // '0.30'
 * Decimal.from(3540).div(1.18).round(2).toFixed(2) // '3000.00'
 */
export class Decimal {
  /** The amount multiplied by 10^DECIMAL_SCALE. */
  readonly #units: bigint

  private constructor(units: bigint) {
    this.#units = units
  }

  /**
   * Creates a decimal from a number, a decimal string (`'12.50'`), a bigint
   * (an integer amount) or another decimal. Extra decimals beyond
   * {@link DECIMAL_SCALE} are rounded half away from zero.
   *
   * @throws {TypeError} If a string is not a plain decimal number.
   * @throws {RangeError} If a number is `NaN` or infinite.
   */
  static from(value: DecimalInput): Decimal {
    if (value instanceof Decimal) return value
    if (typeof value === 'bigint') return new Decimal(value * SCALE_FACTOR)
    if (typeof value === 'number') return new Decimal(parseNumber(value))
    return new Decimal(parseString(value))
  }

  /** The decimal zero. */
  static zero(): Decimal {
    return new Decimal(0n)
  }

  /** Adds all values exactly. Returns zero for an empty list. */
  static sum(values: readonly DecimalInput[]): Decimal {
    return values.reduce<Decimal>((total, value) => total.add(value), Decimal.zero())
  }

  /** Returns `this + other`, exactly. */
  add(other: DecimalInput): Decimal {
    return new Decimal(this.#units + Decimal.from(other).#units)
  }

  /** Returns `this - other`, exactly. */
  sub(other: DecimalInput): Decimal {
    return new Decimal(this.#units - Decimal.from(other).#units)
  }

  /** Returns `this × other`, rounded half away from zero to {@link DECIMAL_SCALE} decimals. */
  mul(other: DecimalInput): Decimal {
    return new Decimal(divideRounded(this.#units * Decimal.from(other).#units, SCALE_FACTOR))
  }

  /**
   * Returns `this ÷ other`, rounded half away from zero to {@link DECIMAL_SCALE} decimals.
   *
   * @throws {RangeError} If `other` is zero.
   */
  div(other: DecimalInput): Decimal {
    const divisor = Decimal.from(other).#units
    if (divisor === 0n) {
      throw new RangeError('Division by zero')
    }
    return new Decimal(divideRounded(this.#units * SCALE_FACTOR, divisor))
  }

  /**
   * Rounds half away from zero to `decimals` places (0 to {@link DECIMAL_SCALE}).
   *
   * @example
   * Decimal.from('1.005').round(2).toFixed(2) // '1.01'
   * Decimal.from('-2.5').round(0).toFixed(0) // '-3'
   */
  round(decimals: number): Decimal {
    assertDecimals(decimals)
    const step = 10n ** BigInt(DECIMAL_SCALE - decimals)
    return new Decimal(divideRounded(this.#units, step) * step)
  }

  /** Returns the absolute value. */
  abs(): Decimal {
    return this.#units < 0n ? new Decimal(-this.#units) : this
  }

  /** Returns -1, 0 or 1 depending on whether `this` is less than, equal to or greater than `other`. */
  compare(other: DecimalInput): -1 | 0 | 1 {
    const otherUnits = Decimal.from(other).#units
    if (this.#units === otherUnits) return 0
    return this.#units < otherUnits ? -1 : 1
  }

  /** Whether both values are numerically equal (`'1.50'` equals `1.5`). */
  equals(other: DecimalInput): boolean {
    return this.compare(other) === 0
  }

  /** Whether the value is exactly zero. */
  isZero(): boolean {
    return this.#units === 0n
  }

  /** Whether the value is below zero. */
  isNegative(): boolean {
    return this.#units < 0n
  }

  /** Whether the value has no fractional part. */
  isInteger(): boolean {
    return this.#units % SCALE_FACTOR === 0n
  }

  /**
   * Formats with exactly `decimals` places, rounding half away from zero.
   * Uses a dot as decimal separator and no thousands separator, as the XML requires.
   *
   * @example
   * Decimal.from(7130).toFixed(2) // '7130.00'
   */
  toFixed(decimals: number): string {
    const rounded = this.round(decimals).#units
    const isNegative = rounded < 0n
    const digits = (isNegative ? -rounded : rounded).toString().padStart(DECIMAL_SCALE + 1, '0')
    const integerPart = digits.slice(0, -DECIMAL_SCALE)
    const fractionPart = digits.slice(-DECIMAL_SCALE, -DECIMAL_SCALE + decimals || undefined)
    const sign = isNegative ? '-' : ''
    return decimals === 0 ? `${sign}${integerPart}` : `${sign}${integerPart}.${fractionPart}`
  }

  /**
   * Formats with the fewest decimals needed (no trailing zeros), up to {@link DECIMAL_SCALE}.
   *
   * @example
   * Decimal.from('2.5000').toString() // '2.5'
   */
  toString(): string {
    return this.toFixed(DECIMAL_SCALE).replace(/\.?0+$/, '')
  }

  /**
   * Converts to a JavaScript number. Use only for display or comparisons
   * outside tax calculations; precision may be lost.
   */
  toNumber(): number {
    return Number(this.toString())
  }

  /** Serializes as a decimal string, so `JSON.stringify` never loses precision. */
  toJSON(): string {
    return this.toString()
  }
}

function assertDecimals(decimals: number): void {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > DECIMAL_SCALE) {
    throw new RangeError(`decimals must be an integer from 0 to ${String(DECIMAL_SCALE)}`)
  }
}
