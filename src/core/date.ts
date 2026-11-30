const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Peru has used UTC-05:00 all year, without daylight saving time, since 1994. */
const LIMA_OFFSET_MS = 5 * 60 * 60 * 1000

/** Calendar date (`YYYY-MM-DD`) of an instant in America/Lima. */
export function toLimaDate(instant: Date): string {
  return new Date(instant.getTime() - LIMA_OFFSET_MS).toISOString().slice(0, 10)
}

/** True for a real calendar date written as `YYYY-MM-DD` (rejects `2026-02-30`). */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value)
  if (match === null) return false
  const [, year = '', month = '', day = ''] = match
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  )
}
