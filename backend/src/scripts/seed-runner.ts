import { execute, queryValue, transaction } from '#/db/query.ts'
import { hashPassword } from '#/helpers/password.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import { seedDemoAvatars } from './demo-avatars.ts'
import { seedDemoData } from './demo-data.ts'

/**
 * Creates the admin account and, in demo mode, demo data. Only adds what is missing:
 * existing users, passwords and data are never changed. Used by `npm run seed` and the init Lambda.
 */

export interface SeedOptions {
  adminEmail: string
  adminPassword: string
  demo: boolean
  demoPassword: string
  /** Optional private demo catalog (kos.json, photos/, avatars/); the committed fixture is used without it. */
  demoDir: string
}

const DEMO_OWNER_EMAIL = 'pemilik@kost.local'

async function ensureAdmin(adminEmail: string, adminPassword: string): Promise<void> {
  if (await userRepository.hasAdmin()) {
    return
  }
  const email = adminEmail.toLowerCase()
  await execute("INSERT INTO users (role, name, email, phone, password_hash) VALUES ('admin', 'Admin', ?, '-', ?)", [
    email,
    await hashPassword(adminPassword),
  ])
  console.log(`Admin dibuat: ${email}`)
}

/** Demo data goes only into a database without kos and without the demo accounts. */
async function needsDemoData(): Promise<boolean> {
  const hasKos = (await queryValue('SELECT id FROM kos LIMIT 1')) !== null
  const hasDemoOwner = (await queryValue('SELECT id FROM users WHERE email = ?', [DEMO_OWNER_EMAIL])) !== null
  return !hasKos && !hasDemoOwner
}

export async function seedDatabase(options: SeedOptions): Promise<void> {
  await ensureAdmin(options.adminEmail, options.adminPassword)
  if (!options.demo) {
    return
  }
  if (await needsDemoData()) {
    // All or nothing, so a failed run can simply be retried.
    await transaction(() => seedDemoData(options.demoDir, options.demoPassword))
  }
  await seedDemoAvatars(options.demoDir)
}
