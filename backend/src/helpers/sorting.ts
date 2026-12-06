import type { Context } from 'hono'
import { queryString } from './request.ts'

export type SortDirection = 'asc' | 'desc'

/** Sortable columns of a list: API key (`?sort=`) → SQL expression. Only these keys are accepted. */
export type SortColumns = Record<string, string>

export interface SortOptions {
  /** Key used when `?sort=` is missing or unknown. */
  defaultKey: string
  defaultDirection: SortDirection
  /** A unique column (e.g. `b.id`) added last so pages never repeat or skip rows. */
  tiebreaker: string
}

/**
 * Builds an ORDER BY clause (without the keyword) from an allowlisted key and direction.
 * The SQL only ever comes from `columns`, never from the request.
 */
export function orderBy(columns: SortColumns, key: string, direction: string, options: SortOptions): string {
  const known = Object.hasOwn(columns, key)
  const column = columns[known ? key : options.defaultKey]
  const fallbackDirection = known ? 'asc' : options.defaultDirection
  const dir = direction === 'asc' || direction === 'desc' ? direction : fallbackDirection
  return `${column} ${dir.toUpperCase()}, ${options.tiebreaker} ${dir.toUpperCase()}`
}

/** Reads `?sort=` and `?dir=asc|desc` into an ORDER BY clause. */
export function readSort(c: Context, columns: SortColumns, options: SortOptions): string {
  return orderBy(columns, queryString(c, 'sort'), queryString(c, 'dir'), options)
}
