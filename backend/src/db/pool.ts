import mysql from 'mysql2/promise'
import type { Pool } from 'mysql2/promise'
import { env } from '#/config/env.ts'

/** The database works in UTC: NOW(), CURDATE() and DATETIME columns are all UTC. */
const DATABASE_TIME_ZONE = '+00:00'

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
    // DATETIME columns become JS Dates (read and written as UTC), so the API sends ISO strings like
    // "2026-01-31T06:45:00.000Z". DATE columns stay plain "YYYY-MM-DD" strings.
    dateStrings: ['DATE'],
    timezone: 'Z',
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
