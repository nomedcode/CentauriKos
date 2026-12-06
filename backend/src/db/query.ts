import { AsyncLocalStorage } from 'node:async_hooks'
import type { Pool, PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { camelCaseRow } from './column-case.ts'
import { getPool } from './pool.ts'

/**
 * A value that can be bound to a `?` placeholder. Dates are written as UTC.
 * Arrays expand to a comma separated list, e.g. `WHERE id IN (?)` with `[[1, 2, 3]]`.
 */
export type SqlValue = string | number | boolean | null | Date | SqlValue[]

export interface ExecuteResult {
  affectedRows: number
  insertId: number
}

/** Holds the connection of the transaction that is running in the current async context. */
const transactionStorage = new AsyncLocalStorage<PoolConnection>()

/** Uses the current transaction's connection if there is one, otherwise the pool. */
function executor(): Pool | PoolConnection {
  return transactionStorage.getStore() ?? getPool()
}

/**
 * Runs a SELECT and returns all rows. Column names are converted to camelCase,
 * e.g. `SELECT created_at, kos_id AS kos` gives `{ createdAt, kos }`.
 */
export async function query<T>(sql: string, params: SqlValue[] = []): Promise<T[]> {
  const [rows] = await executor().query<RowDataPacket[]>(sql, params)
  return rows.map((row) => camelCaseRow(row)) as T[]
}

/** Runs a SELECT and returns the first row, or null. */
export async function queryOne<T>(sql: string, params: SqlValue[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

/** Runs a SELECT and returns the first column of the first row, or null. */
export async function queryValue<T = unknown>(sql: string, params: SqlValue[] = []): Promise<T | null> {
  const row = await queryOne<Record<string, unknown>>(sql, params)
  if (!row) {
    return null
  }
  const firstValue = Object.values(row)[0]
  return (firstValue ?? null) as T | null
}

/** Runs a SELECT and returns the first column as a number (0 when empty). */
export async function queryNumber(sql: string, params: SqlValue[] = []): Promise<number> {
  return Number((await queryValue(sql, params)) ?? 0)
}

/** Runs an INSERT / UPDATE / DELETE. */
export async function execute(sql: string, params: SqlValue[] = []): Promise<ExecuteResult> {
  const [result] = await executor().query<ResultSetHeader>(sql, params)
  return { affectedRows: result.affectedRows, insertId: result.insertId }
}

/**
 * Runs `work` inside a database transaction. Every query/execute call made inside
 * `work` (also from repositories) uses the transaction's connection automatically.
 * Throwing inside `work` rolls everything back. Nested calls join the outer transaction.
 */
export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  if (transactionStorage.getStore()) {
    return work()
  }

  const connection = await getPool().getConnection()
  try {
    await connection.beginTransaction()
    const result = await transactionStorage.run(connection, work)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
