import type { Context } from 'hono'
import type { SqlValue } from '#/db/query.ts'
import { queryString } from './request.ts'

/**
 * Filterable columns of a list: query parameter (the column key, e.g. `?seeker=budi`) → SQL expression.
 * `contains` matches part of the value (LIKE), `equals` the exact value (statuses, roles, types).
 */
export type FilterColumns = Record<string, { sql: string; match: 'contains' | 'equals' }>

/** WHERE conditions (joined with AND by the caller) and their parameters. */
export interface ColumnFilterClause {
  conditions: string[]
  params: SqlValue[]
}

export const NO_COLUMN_FILTERS: ColumnFilterClause = { conditions: [], params: [] }

/** Escapes LIKE wildcards so `50%` searches for the text "50%". */
function likeTerm(value: string): string {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
}

/** Builds conditions from the given values. Only keys in `columns` are used; empty values are ignored. */
export function columnFilterClause(columns: FilterColumns, values: Record<string, string>): ColumnFilterClause {
  const clause: ColumnFilterClause = { conditions: [], params: [] }
  for (const [key, column] of Object.entries(columns)) {
    const value = (values[key] ?? '').trim()
    if (value === '') {
      continue
    }
    if (column.match === 'contains') {
      clause.conditions.push(`${column.sql} LIKE ?`)
      clause.params.push(likeTerm(value))
    } else {
      clause.conditions.push(`${column.sql} = ?`)
      clause.params.push(value)
    }
  }
  return clause
}

/** Reads one query parameter per filterable column (`?seeker=budi&room=deluxe`). */
export function readColumnFilters(c: Context, columns: FilterColumns): ColumnFilterClause {
  const values: Record<string, string> = {}
  for (const key of Object.keys(columns)) {
    values[key] = queryString(c, key)
  }
  return columnFilterClause(columns, values)
}
