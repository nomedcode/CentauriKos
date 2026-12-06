/**
 * Date helpers that always work in Asia/Jakarta time (UTC+7, no daylight saving),
 * independent of the server time zone. AWS Lambda always runs in UTC.
 */

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000
const JAKARTA_OFFSET_LABEL = '+07:00'

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const pad = (value: number, length = 2) => String(value).padStart(length, '0')

/** Shifts a moment so that its UTC fields read as Jakarta wall-clock time. */
function toJakartaClock(moment: Date): Date {
  return new Date(moment.getTime() + JAKARTA_OFFSET_MS)
}

function formatDateParts(clock: Date): string {
  return `${clock.getUTCFullYear()}-${pad(clock.getUTCMonth() + 1)}-${pad(clock.getUTCDate())}`
}

function formatTimeParts(clock: Date): string {
  return `${pad(clock.getUTCHours())}:${pad(clock.getUTCMinutes())}:${pad(clock.getUTCSeconds())}`
}

/** Today's date in Jakarta, "YYYY-MM-DD". */
export function todayInJakarta(now: Date = new Date()): string {
  return formatDateParts(toJakartaClock(now))
}

/** A moment as a MySQL DATETIME in Jakarta time, "YYYY-MM-DD HH:mm:ss". */
export function toSqlDateTime(moment: Date): string {
  const clock = toJakartaClock(moment)
  return `${formatDateParts(clock)} ${formatTimeParts(clock)}`
}

/** A moment as ISO 8601 with the Jakarta offset, "YYYY-MM-DDTHH:mm:ss+07:00". */
export function toJakartaIso(moment: Date = new Date()): string {
  const clock = toJakartaClock(moment)
  return `${formatDateParts(clock)}T${formatTimeParts(clock)}${JAKARTA_OFFSET_LABEL}`
}

/** Parses a MySQL DATETIME string that holds Jakarta time. */
export function parseSqlDateTime(value: string): Date {
  return new Date(value.replace(' ', 'T') + JAKARTA_OFFSET_LABEL)
}

/** Converts a MySQL DATETIME (Jakarta time) to ISO 8601 with offset. */
export function sqlDateTimeToIso(value: string): string {
  return toJakartaIso(parseSqlDateTime(value))
}

/** Today's date in Jakarta as "yyMMdd", used in booking codes. */
export function compactDateInJakarta(now: Date = new Date()): string {
  return todayInJakarta(now).slice(2).replaceAll('-', '')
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

function parseDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
}

/** Adds days to a "YYYY-MM-DD" date. */
export function addDays(value: string, days: number): string {
  const date = parseDate(value)
  date.setUTCDate(date.getUTCDate() + days)
  return formatDateParts(date)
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
  return formatDateParts(new Date(Date.UTC(targetYear, normalizedMonthIndex, day)))
}
