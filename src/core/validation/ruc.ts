const RUC_FORMAT = /^\d{11}$/
const WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const

/**
 * Prefixes SUNAT assigns: 10 (natural person), 15 and 17 (special cases),
 * 16 (non-domiciled) and 20 (legal entity).
 */
const PREFIXES = new Set(['10', '15', '16', '17', '20'])

/** Expected check digit (11th digit) of the first 10 digits of a RUC. */
function checkDigit(firstTen: string): number {
  let sum = 0
  for (const [index, weight] of WEIGHTS.entries()) {
    sum += Number(firstTen.charAt(index)) * weight
  }
  const digit = 11 - (sum % 11)
  if (digit === 10) return 0
  if (digit === 11) return 1
  return digit
}

/**
 * True when `value` is a structurally valid RUC: 11 digits, a known prefix and
 * a correct module-11 check digit. It does not ask SUNAT whether the RUC is active.
 */
export function isValidRuc(value: unknown): value is string {
  if (typeof value !== 'string' || !RUC_FORMAT.test(value)) return false
  if (!PREFIXES.has(value.slice(0, 2))) return false
  return checkDigit(value.slice(0, 10)) === Number(value.charAt(10))
}
