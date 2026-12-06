/**
 * Database columns are snake_case, TypeScript code and the API use camelCase.
 * Rows are converted once, when they come out of the database.
 */

/** `payment_due_at` → `paymentDueAt` */
export function snakeToCamel(name: string): string {
  return name.replace(/_([a-z0-9])/g, (_match, character: string) => character.toUpperCase())
}

/** Returns a copy of a row with camelCase column names. Values are not touched. */
export function camelCaseRow(row: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [column, value] of Object.entries(row)) {
    result[snakeToCamel(column)] = value
  }
  return result
}
