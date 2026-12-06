/**
 * Date helpers. The server works only in UTC: DATETIME columns store UTC,
 * the API sends ISO 8601 UTC strings, and the frontend shows them in the visitor's time zone.
 * DATE columns (e.g. bookings.start_date) are plain calendar dates without a time zone.
 */

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const pad = (value: number) => String(value).padStart(2, '0')

function formatDate(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
}

/** Today's date in UTC, "YYYY-MM-DD". */
export function todayUtc(now: Date = new Date()): string {
  return formatDate(now)
}

/** A date as "yyMMdd" (UTC), used in booking codes. */
export function compactDate(moment: Date = new Date()): string {
  return formatDate(moment).slice(2).replaceAll('-', '')
}

/** ISO 8601 in UTC with an explicit offset and no milliseconds, "YYYY-MM-DDTHH:mm:ss+00:00" (DOKU format). */
export function toIsoWithOffset(moment: Date = new Date()): string {
  return moment.toISOString().slice(0, 19) + '+00:00'
}

/** True for a real calendar date written as "YYYY-MM-DD" (rejects 2026-02-30). */
export function isValidDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** Adds days to a "YYYY-MM-DD" date. */
export function addDays(value: string, days: number): string {
  const date = parseDate(value)
  date.setUTCDate(date.getUTCDate() + days)
  return formatDate(date)
}

/**
 * Adds months to a "YYYY-MM-DD" date, clamping the day to the target month.
 * Example: 2026-01-31 + 1 month = 2026-02-28.
 */
export function addMonths(value: string, months: number): string {
  const start = parseDate(value)
  const targetMonthIndex = start.getUTCMonth() + months
  const targetYear = start.getUTCFullYear() + Math.floor(targetMonthIndex / 12)
  const normalizedMonthIndex = ((targetMonthIndex % 12) + 12) % 12
  const day = Math.min(start.getUTCDate(), daysInMonth(targetYear, normalizedMonthIndex))
  return formatDate(new Date(Date.UTC(targetYear, normalizedMonthIndex, day)))
}
