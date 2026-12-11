import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import mysql from 'mysql2/promise'
import type { Connection, RowDataPacket } from 'mysql2/promise'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

/**
 * Runs the init Lambda handler against a real MySQL server; root plays the Aurora master user.
 * Uses TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USER, TEST_DB_PASS like migrate.int.test.ts.
 */

const host = process.env.TEST_DB_HOST ?? '127.0.0.1'
const port = Number(process.env.TEST_DB_PORT ?? 3307)
const masterUser = process.env.TEST_DB_USER ?? 'root'
const masterPassword = process.env.TEST_DB_PASS ?? 'rootpass'
const appUser = `ck_app_${Date.now() % 100000}`
const appPassword = 'AppUserPassw0rd123456'

const databases: string[] = []
let admin: Connection

const event = {
  mode: 'fresh' as const,
  masterUser,
  masterPassword,
  adminEmail: 'admin@init-test.local',
  adminPassword: 'AdminPassw0rd123456',
  demoPassword: 'DemoPassw0rd123456',
}

/** Loads a fresh copy of the handler whose env points at `database`. */
async function loadHandler(database: string) {
  Object.assign(process.env, {
    DB_HOST: host,
    DB_PORT: String(port),
    DB_NAME: database,
    DB_USER: appUser,
    DB_PASS: appPassword,
    DB_SSL: '',
    DB_CONNECTION_LIMIT: '1',
    DEMO_MODE: '1',
    STORAGE_DRIVER: 'local',
    UPLOADS_DIR: mkdtempSync(join(tmpdir(), 'init-uploads-')),
    DATABASE_DIR: resolve(import.meta.dirname, '../../database'),
  })
  databases.push(database)
  vi.resetModules()
  return (await import('../../src/init-lambda.ts')).handler
}

async function count(database: string, sql: string): Promise<number> {
  const [[row]] = await admin.query<RowDataPacket[]>(`SELECT (${sql.replaceAll('{db}', database)}) AS n`)
  return Number(row.n)
}

beforeAll(async () => {
  admin = await mysql.createConnection({ host, port, user: masterUser, password: masterPassword, ssl: { rejectUnauthorized: false } })
})

afterAll(async () => {
  for (const name of databases) {
    await admin.query(`DROP DATABASE IF EXISTS ${name}`)
  }
  await admin.query(`DROP USER IF EXISTS ?@'%'`, [appUser])
  await admin.end()
})

describe('init Lambda', () => {
  it('creates the schema, a DML-only app user, the admin and demo data on an empty cluster', async () => {
    const database = `kost_inittest_${Date.now()}`
    const handler = await loadHandler(database)

    const result = await handler(event)

    expect(result).toMatchObject({ baseline: 'created', seeded: true })
    expect(await count(database, "SELECT COUNT(*) FROM {db}.users WHERE role = 'admin'")).toBe(1)
    expect(await count(database, 'SELECT COUNT(*) FROM {db}.kos')).toBe(12)
    expect(await count(database, 'SELECT COUNT(*) FROM {db}.kos_photos')).toBeGreaterThan(0)

    const [grants] = await admin.query<RowDataPacket[]>(`SHOW GRANTS FOR ?@'%'`, [appUser])
    const grantText = grants.map((row) => Object.values(row)[0]).join('\n')
    expect(grantText).toMatch(/SELECT, INSERT, UPDATE, DELETE ON `kost_inittest_\d+`\.\*/)
    expect(grantText).not.toMatch(/\b(DROP|ALTER|CREATE|ALL PRIVILEGES)\b/)
  }, 180_000)

  it('changes nothing on a second run (no duplicate demo data, admin password kept)', async () => {
    const database = databases.at(-1)!
    const handler = await loadHandler(database)
    databases.pop() // already tracked
    const [[before]] = await admin.query<RowDataPacket[]>(`SELECT password_hash FROM ${database}.users WHERE role = 'admin'`)

    const result = await handler({ ...event, adminPassword: 'ADifferentPassw0rd999' })

    expect(result).toMatchObject({ baseline: 'existing', seeded: true })
    expect(await count(database, 'SELECT COUNT(*) FROM {db}.kos')).toBe(12)
    expect(await count(database, "SELECT COUNT(*) FROM {db}.users WHERE email = 'pemilik@kost.local'")).toBe(1)
    const [[after]] = await admin.query<RowDataPacket[]>(`SELECT password_hash FROM ${database}.users WHERE role = 'admin'`)
    expect(after.password_hash).toBe(before.password_hash)
  }, 120_000)

  it('updates an existing database with a short demo password (no demo account is created)', async () => {
    const database = databases.at(-1)!
    const handler = await loadHandler(database)
    databases.pop() // already tracked
    const demoHash = `SELECT password_hash FROM ${database}.users WHERE email = 'pemilik@kost.local'`
    const [[before]] = await admin.query<RowDataPacket[]>(demoHash)

    const result = await handler({ ...event, demoPassword: 'short' })

    expect(result).toMatchObject({ baseline: 'existing', seeded: true })
    expect(await count(database, "SELECT COUNT(*) FROM {db}.users WHERE email = 'pemilik@kost.local'")).toBe(1)
    const [[after]] = await admin.query<RowDataPacket[]>(demoHash)
    expect(after.password_hash).toBe(before.password_hash)
  }, 120_000)

  it('restores with a short demo password', async () => {
    const database = `kost_restoreshorttest_${Date.now()}`
    const handler = await loadHandler(database)

    const result = await handler({ ...event, mode: 'restore', demoPassword: 'short' })

    expect(result).toMatchObject({ seeded: false })
  }, 180_000)

  it('refuses to create demo accounts with a short demo password', async () => {
    const database = `kost_demoshorttest_${Date.now()}`
    const handler = await loadHandler(database)

    await expect(handler({ ...event, demoPassword: 'password123' })).rejects.toThrow(/demoPassword must be at least 16 characters/)
    expect(await count(database, 'SELECT COUNT(*) FROM {db}.users')).toBe(0)
  }, 180_000)

  it('does not seed demo data in restore mode', async () => {
    const database = `kost_restoretest_${Date.now()}`
    const handler = await loadHandler(database)

    const result = await handler({ ...event, mode: 'restore' })

    expect(result).toMatchObject({ seeded: false })
    expect(await count(database, 'SELECT COUNT(*) FROM {db}.kos')).toBe(0)
  }, 180_000)

  it('rejects a default or short admin password before touching the database', async () => {
    const handler = await loadHandler(`kost_rejecttest_${Date.now()}`)

    await expect(handler({ ...event, adminPassword: 'admin12345' })).rejects.toThrow(/adminPassword/)
  })

  it('rejects a missing demo password before touching the database', async () => {
    const handler = await loadHandler(`kost_nodemotest_${Date.now()}`)
    const { demoPassword: _omitted, ...withoutDemoPassword } = event

    await expect(handler(withoutDemoPassword as typeof event)).rejects.toThrow('demoPassword is required')
  })
})
