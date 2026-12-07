import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { env } from '#/config/env.ts'
import { isDemoMode } from '#/config/features.ts'
import { closePool, usesTls } from '#/db/pool.ts'
import { queryValue } from '#/db/query.ts'
import { seedDatabase } from './seed-runner.ts'

/**
 * Prepares the database: creates the admin account and, in demo mode, demo data.
 * Safe to run on every start (it only adds what is missing).
 * Usage: npm run seed
 */

const DEMO_DIR = resolve(import.meta.dirname, '../../database/demo')

async function waitForDatabase(): Promise<void> {
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      await queryValue('SELECT 1')
      return
    } catch {
      console.log('Menunggu database...')
      await sleep(2000)
    }
  }
  throw new Error('Database tidak dapat dihubungi')
}

/** The defaults are public (README); only a local database may use them. */
function refuseDefaultPasswordsOnRemoteDatabase(): void {
  if (usesTls() && (env.ADMIN_PASSWORD === 'admin12345' || env.DEMO_PASSWORD === 'password123')) {
    throw new Error('Set ADMIN_PASSWORD and DEMO_PASSWORD: the defaults are only allowed on a local database')
  }
}

try {
  refuseDefaultPasswordsOnRemoteDatabase()
  await waitForDatabase()
  await seedDatabase({
    adminEmail: env.ADMIN_EMAIL,
    adminPassword: env.ADMIN_PASSWORD,
    demo: isDemoMode(),
    demoPassword: env.DEMO_PASSWORD,
    demoDir: DEMO_DIR,
  })
} finally {
  await closePool()
}
