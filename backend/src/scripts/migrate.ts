import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import mysql from 'mysql2/promise'
import type { Connection } from 'mysql2/promise'
import { env } from '#/config/env.ts'
import { ensureBaseline, migrate } from '#/db/migrate.ts'
import { connectionSecurity } from '#/db/pool.ts'

/**
 * Creates the baseline schema on an empty database and applies pending migrations.
 * Usage: npm run migrate   (uses DB_* from .env; the Docker backend runs it on every start)
 */

const DATABASE_DIR = resolve(import.meta.dirname, '../../database')

async function connect(): Promise<Connection> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        user: env.DB_USER,
        password: env.DB_PASS,
        charset: 'utf8mb4',
        timezone: 'Z',
        multipleStatements: true,
        connectTimeout: 20_000,
        ...connectionSecurity(),
      })
    } catch (error) {
      if (attempt >= 30) {
        throw error
      }
      console.log('Menunggu database...')
      await sleep(2000)
    }
  }
}

const connection = await connect()
try {
  if ((await ensureBaseline(connection, DATABASE_DIR)) === 'created') {
    console.log('Skema awal dibuat dari regions.sql + schema.sql')
  }
  await migrate(connection, resolve(DATABASE_DIR, 'migrations'))
} finally {
  await connection.end()
}
