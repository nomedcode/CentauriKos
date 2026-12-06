import mysql from 'mysql2/promise'
import type { Pool } from 'mysql2/promise'
import { env } from '#/config/env.ts'

/** All dates in the database are Asia/Jakarta wall-clock time. */
export const DATABASE_TIME_ZONE = '+07:00'

let pool: Pool | null = null

function createPool(): Pool {
  const newPool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASS,
    charset: 'utf8mb4',
    connectionLimit: env.DB_CONNECTION_LIMIT,
    connectTimeout: 20_000,
    enableKeepAlive: true,
    // Return DATE/DATETIME columns as plain strings ("2026-01-31 13:45:00"), exactly as stored.
    dateStrings: true,
    timezone: DATABASE_TIME_ZONE,
    ssl: env.DB_SSL ? 'Amazon RDS' : undefined,
  })

  newPool.on('connection', (connection) => {
    connection.query(`SET time_zone = '${DATABASE_TIME_ZONE}'`)
  })

  return newPool
}

/** Returns the shared connection pool, creating it on first use. */
export function getPool(): Pool {
  if (!pool) {
    pool = createPool()
  }
  return pool
}

/** Closes the pool. Used by CLI scripts so the process can exit. */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}
