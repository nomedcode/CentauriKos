import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import mysql from 'mysql2/promise'
import type { Connection, RowDataPacket } from 'mysql2/promise'
import { env } from '#/config/env.ts'
import { ensureBaseline, migrate } from '#/db/migrate.ts'
import { closePool, connectionSecurity, usesTls } from '#/db/pool.ts'
import { seedDatabase } from '#/scripts/seed-runner.ts'

/**
 * Database initialization Lambda (no HTTP endpoint; invoked by scripts/deployment/deploy.sh).
 *
 * 1. Waits for Aurora (it may be resuming from 0 ACU or still starting).
 * 2. Creates the database and the app user (DML only), and syncs the app user's password.
 * 3. Creates the baseline schema on an empty database and applies pending migrations.
 * 4. Seeds the admin and demo data (fresh mode only); existing users and data are never changed.
 *
 * Master and seed passwords arrive in the invocation payload, so they are never stored in the
 * function configuration. The app user's credentials come from the function environment (DB_USER / DB_PASS).
 */

export interface InitEvent {
  mode: 'fresh' | 'restore'
  masterUser: string
  masterPassword: string
  adminEmail: string
  adminPassword: string
  demoPassword: string
}

export interface InitResult {
  baseline: 'created' | 'existing'
  applied: string[]
  seeded: boolean
  counts: { users: number; kos: number; regions: number }
}

const MIN_PASSWORD_LENGTH = 16
const CONNECT_ATTEMPTS = 20
const DATABASE_DIR = env.DATABASE_DIR ?? resolve(import.meta.dirname, 'database')

function log(step: string, details: Record<string, unknown> = {}): void {
  console.log(JSON.stringify({ source: 'init', step, ...details }))
}

function validate(event: InitEvent): void {
  if (event.mode !== 'fresh' && event.mode !== 'restore') {
    throw new Error('mode must be "fresh" or "restore"')
  }
  for (const field of ['masterUser', 'masterPassword', 'adminEmail'] as const) {
    if (!event[field]) {
      throw new Error(`${field} is required`)
    }
  }
  if (!event.adminPassword || event.adminPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`adminPassword must be at least ${MIN_PASSWORD_LENGTH} characters (generated per deployment, never a default)`)
  }
  if (typeof event.demoPassword !== 'string') {
    throw new Error('demoPassword is required')
  }
  // Its length is checked by seedDatabase, and only when it creates the demo accounts:
  // restores and updates keep the existing accounts, so an older short password must not block them.
  if (env.DB_USER === event.masterUser) {
    throw new Error('DB_USER must be the application user, not the master user')
  }
  if (env.DB_PASS.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`DB_PASS must be at least ${MIN_PASSWORD_LENGTH} characters`)
  }
}

/** Errors worth retrying while Aurora starts or resumes; wrong credentials fail at once. */
const RETRYABLE_CONNECT_ERRORS = new Set(['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN', 'ECONNRESET', 'PROTOCOL_CONNECTION_LOST'])

async function connectAsMaster(event: InitEvent): Promise<Connection> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await mysql.createConnection({
        host: env.DB_HOST,
        port: env.DB_PORT,
        user: event.masterUser,
        password: event.masterPassword,
        charset: 'utf8mb4',
        timezone: 'Z',
        multipleStatements: true,
        connectTimeout: 20_000,
        ...connectionSecurity(),
      })
    } catch (error) {
      const code = (error as { code?: string }).code ?? ''
      if (attempt >= CONNECT_ATTEMPTS || !RETRYABLE_CONNECT_ERRORS.has(code)) {
        throw new Error(`Cannot connect to the database as the master user (code ${code || 'unknown'})`)
      }
      log('waiting-for-database', { attempt, code })
      await sleep(5000)
    }
  }
}

async function ensureDatabaseAndAppUser(master: Connection): Promise<void> {
  const database = mysql.escapeId(env.DB_NAME)
  const requireSsl = usesTls() ? ' REQUIRE SSL' : ''
  await master.query(`CREATE DATABASE IF NOT EXISTS ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  await master.query(`USE ${database}`)
  await master.query("SET time_zone = '+00:00'")
  try {
    await master.query(`CREATE USER IF NOT EXISTS ?@'%' IDENTIFIED BY ?${requireSsl}`, [env.DB_USER, env.DB_PASS])
    // Keeps the password in sync with SSM, also after restoring a snapshot taken under an older password.
    await master.query(`ALTER USER ?@'%' IDENTIFIED BY ?${requireSsl}`, [env.DB_USER, env.DB_PASS])
    await master.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${database}.* TO ?@'%'`, [env.DB_USER])
  } catch (error) {
    // The client-side formatted SQL contains the password; never let it reach the logs.
    throw new Error(`App user setup failed (code ${(error as { code?: string }).code ?? 'unknown'})`)
  }
}

async function countRows(master: Connection): Promise<InitResult['counts']> {
  const [[row]] = await master.query<RowDataPacket[]>(
    'SELECT (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM kos) AS kos, (SELECT COUNT(*) FROM regions) AS regions',
  )
  return { users: Number(row.users), kos: Number(row.kos), regions: Number(row.regions) }
}

export async function handler(event: InitEvent): Promise<InitResult> {
  validate(event)
  log('start', { mode: event.mode, database: env.DB_NAME })

  const master = await connectAsMaster(event)
  try {
    await ensureDatabaseAndAppUser(master)
    log('app-user-ready', { user: env.DB_USER })

    const baseline = await ensureBaseline(master, DATABASE_DIR)
    log('baseline', { baseline })
    const applied = await migrate(master, resolve(DATABASE_DIR, 'migrations'), (message) => log('migrate', { message }))

    const seeded = event.mode === 'fresh'
    if (seeded) {
      await seedDatabase({
        adminEmail: event.adminEmail,
        adminPassword: event.adminPassword,
        demo: env.DEMO_MODE,
        demoPassword: event.demoPassword,
        minDemoPasswordLength: MIN_PASSWORD_LENGTH,
        demoDir: resolve(DATABASE_DIR, 'demo'),
      })
    }

    const counts = await countRows(master)
    if (counts.regions === 0 || (seeded && counts.users === 0)) {
      throw new Error(`Initialization check failed: ${JSON.stringify(counts)}`)
    }
    log('done', { baseline, applied, seeded, counts })
    return { baseline, applied, seeded, counts }
  } finally {
    await master.end()
    await closePool()
  }
}
