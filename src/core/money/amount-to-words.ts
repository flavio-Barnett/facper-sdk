import { Decimal, type DecimalInput } from './decimal.js'

/** Currencies the library issues documents in. */
export type Currency = 'PEN' | 'USD'

/** Largest amount SUNAT accepts in a total: 12 integer digits (format n(12,2)). */
export const MAX_LEGEND_AMOUNT = Decimal.from('999999999999.99')

function currencyName(currency: Currency): string {
  switch (currency) {
    case 'PEN':
      return 'SOLES'
    case 'USD':
      return 'DÓLARES AMERICANOS'
  }
}

const UNITS = [
  'CERO',
  'UNO',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE',
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
  'VEINTE',
  'VEINTIUNO',
  'VEINTIDÓS',
  'VEINTITRÉS',
  'VEINTICUATRO',
  'VEINTICINCO',
  'VEINTISÉIS',
  'VEINTISIETE',
  'VEINTIOCHO',
  'VEINTINUEVE',
] as const

const TENS = [
  '',
  '',
  '',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA',
] as const

const HUNDREDS = [
  '',
  'CIENTO',
  'DOSCIENTOS',
  'TRESCIENTOS',
  'CUATROCIENTOS',
  'QUINIENTOS',
  'SEISCIENTOS',
  'SETECIENTOS',
  'OCHOCIENTOS',
  'NOVECIENTOS',
] as const

function wordAt(list: readonly string[], index: number): string {
  const word = list.at(index)
  if (word === undefined) {
    throw new RangeError(`No word for index ${String(index)}`)
  }
  return word
}

/** Spells 0 to 99. */
function spellTens(value: number): string {
  if (value < 30) return wordAt(UNITS, value)
  const ten = wordAt(TENS, Math.floor(value / 10))
  const unit = value % 10
  return unit === 0 ? ten : `${ten} Y ${wordAt(UNITS, unit)}`
}

/** Spells 0 to 999. */
function spellHundreds(value: number): string {
  if (value === 100) return 'CIEN'
  const hundred = Math.floor(value / 100)
  const rest = value % 100
  if (hundred === 0) return spellTens(rest)
  const hundredWord = wordAt(HUNDREDS, hundred)
  return rest === 0 ? hundredWord : `${hundredWord} ${spellTens(rest)}`
}

/**
 * Shortens a trailing "UNO" before a noun: "VEINTIUNO MIL" → "VEINTIÚN MIL",
 * "UNO MILLONES" never happens because 1 million is handled apart.
 */
function apocopate(words: string): string {
  if (words.endsWith('VEINTIUNO')) return `${words.slice(0, -'VEINTIUNO'.length)}VEINTIÚN`
  if (words.endsWith('UNO')) return `${words.slice(0, -'UNO'.length)}UN`
  return words
}

/** Spells 0 to 999 999. */
function spellThousands(value: number): string {
  const thousands = Math.floor(value / 1000)
  const rest = value % 1000
  if (thousands === 0) return spellHundreds(rest)
  const thousandWords = thousands === 1 ? 'MIL' : `${apocopate(spellHundreds(thousands))} MIL`
  return rest === 0 ? thousandWords : `${thousandWords} ${spellHundreds(rest)}`
}

/** Spells a whole number from 0 to 999 999 999 999 in Spanish capitals. */
function spellInteger(value: number): string {
  const millions = Math.floor(value / 1_000_000)
  const rest = value % 1_000_000
  if (millions === 0) return spellThousands(rest)
  const millionWords =
    millions === 1 ? 'UN MILLÓN' : `${apocopate(spellThousands(millions))} MILLONES`
  return rest === 0 ? millionWords : `${millionWords} ${spellThousands(rest)}`
}

/**
 * Writes an amount in words for the legend SUNAT requires on every invoice
 * (`cbc:Note` with `languageLocaleID="1000"`).
 *
 * The amount is rounded to 2 decimals; cents are written as a fraction of 100.
 *
 * @example
 * amountToWords(7130, 'PEN') // 'SIETE MIL CIENTO TREINTA CON 00/100 SOLES'
 * amountToWords('21000.5', 'USD') // 'VEINTIÚN MIL CON 50/100 DÓLARES AMERICANOS'
 *
 * @throws {RangeError} If the amount is negative or above {@link MAX_LEGEND_AMOUNT}.
 */
export function amountToWords(amount: DecimalInput, currency: Currency): string {
  const rounded = Decimal.from(amount).round(2)
  if (rounded.isNegative()) {
    throw new RangeError('The amount in words cannot be negative')
  }
  if (rounded.compare(MAX_LEGEND_AMOUNT) > 0) {
    throw new RangeError(`The amount in words cannot exceed ${MAX_LEGEND_AMOUNT.toFixed(2)}`)
  }
  const [integerText = '0', centsText = '00'] = rounded.toFixed(2).split('.')
  return `${spellInteger(Number(integerText))} CON ${centsText}/100 ${currencyName(currency)}`
}
