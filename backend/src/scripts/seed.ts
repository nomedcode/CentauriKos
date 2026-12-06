import { resolve } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { env } from '#/config/env.ts'
import { isDemoMode } from '#/config/features.ts'
import { closePool } from '#/db/pool.ts'
import { execute, queryValue } from '#/db/query.ts'
import { hashPassword } from '#/helpers/password.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import { seedDemoAvatars } from './demo-avatars.ts'
import { seedDemoData } from './demo-data.ts'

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

async function ensureAdmin(): Promise<void> {
  if (await userRepository.hasAdmin()) {
    return
  }
  const email = env.ADMIN_EMAIL.toLowerCase()
  await execute("INSERT INTO users (role, name, email, phone, password_hash) VALUES ('admin', 'Admin', ?, '-', ?)", [
    email,
    await hashPassword(env.ADMIN_PASSWORD),
  ])
  console.log(`Admin dibuat: ${email}`)
}

async function main(): Promise<void> {
  await waitForDatabase()
  await ensureAdmin()

  if (isDemoMode()) {
    const hasKos = (await queryValue('SELECT id FROM kos LIMIT 1')) !== null
    if (!hasKos) {
      await seedDemoData(DEMO_DIR)
    }
    await seedDemoAvatars(DEMO_DIR)
  }
}

try {
  await main()
} finally {
  await closePool()
}
