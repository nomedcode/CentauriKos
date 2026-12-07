import mysql from 'mysql2/promise'
import type { Pool } from 'mysql2/promise'
import { env } from '#/config/env.ts'

/** The database works in UTC: NOW(), CURDATE() and DATETIME columns are all UTC. */
const DATABASE_TIME_ZONE = '+00:00'

let pool: Pool | null = null

/** TLS is always on in Lambda (Aurora), whatever DB_SSL says, so a missing or mistyped flag can't fall back to plaintext. */
export function usesTls(): boolean {
  return env.DB_SSL || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME)
}

/**
 * Aurora: TLS verified against the bundled Amazon RDS CA.
 * Local Docker MySQL (no TLS): MySQL 8.4's caching_sha2_password needs the server's RSA key for a
 * user's first login, which mysql2 only fetches over plaintext when allowed. Fine on the local Docker network only.
 */
export function connectionSecurity() {
  return usesTls() ? { ssl: 'Amazon RDS' } : { allowPublicKeyRetrieval: true }
}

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
    ...connectionSecurity(),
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

/** Closes the pool. Used by CLI scripts so the process can exit, and by the Lambda handler after every invocation. */
export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
  }
}
