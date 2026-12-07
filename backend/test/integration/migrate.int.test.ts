import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import mysql from 'mysql2/promise'
import type { Connection, RowDataPacket } from 'mysql2/promise'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ensureBaseline, migrate } from '../../src/db/migrate.ts'

/**
 * Runs against a real MySQL server (docker compose db, or the CI service container).
 * Needs a user that may create databases: TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USER, TEST_DB_PASS.
 */

const DATABASE_DIR = resolve(import.meta.dirname, '../../database')
const testDatabases: string[] = []
let admin: Connection

function settings(database?: string) {
  return {
    host: process.env.TEST_DB_HOST ?? '127.0.0.1',
    port: Number(process.env.TEST_DB_PORT ?? 3307),
    user: process.env.TEST_DB_USER ?? 'root',
    password: process.env.TEST_DB_PASS ?? 'rootpass',
    database,
    multipleStatements: true,
    // The MySQL container uses a self-signed certificate; TLS is still needed for caching_sha2_password.
    ssl: { rejectUnauthorized: false },
  }
}

async function freshDatabase(): Promise<string> {
  const name = `kost_migtest_${Date.now()}_${testDatabases.length}`
  await admin.query(`CREATE DATABASE ${name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`)
  testDatabases.push(name)
  return name
}

function folderWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'migrations-'))
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content)
  }
  return dir
}

/** A tiny baseline, so most tests don't import 90k regions. */
function smallBaselineDir(): string {
  return folderWith({
    'regions.sql': 'CREATE TABLE regions (code VARCHAR(13) PRIMARY KEY, name VARCHAR(100) NOT NULL);',
    'schema.sql': 'CREATE TABLE users (id INT PRIMARY KEY, email VARCHAR(190) NOT NULL);',
  })
}

async function appliedIds(connection: Connection): Promise<string[]> {
  const [rows] = await connection.query<RowDataPacket[]>('SELECT id FROM schema_migrations ORDER BY id')
  return rows.map((row) => row.id)
}

const quiet = () => {}

beforeAll(async () => {
  admin = await mysql.createConnection(settings())
})

afterAll(async () => {
  for (const name of testDatabases) {
    await admin.query(`DROP DATABASE IF EXISTS ${name}`)
  }
  await admin.end()
})

describe('migrations against MySQL', () => {
  it('initializes an empty database from regions.sql + schema.sql, then applies migrations', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    const dir = folderWith({ '0001_add_phone_index.sql': 'CREATE INDEX idx_users_phone ON users (phone);' })

    expect(await ensureBaseline(connection, DATABASE_DIR)).toBe('created')
    expect(await migrate(connection, dir, quiet)).toEqual(['0001_add_phone_index'])

    const [[regions]] = await connection.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM regions')
    expect(regions.n).toBeGreaterThan(90_000)
    const [[setting]] = await connection.query<RowDataPacket[]>("SELECT value FROM settings WHERE `key` = 'platform_fee_percent'")
    expect(setting.value).toBe('2.5')
    await connection.end()
  }, 120_000)

  it('is a no-op when run again', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    const dir = folderWith({ '0001_a.sql': 'ALTER TABLE users ADD COLUMN nickname VARCHAR(50) NULL;' })

    await ensureBaseline(connection, smallBaselineDir())
    await migrate(connection, dir, quiet)

    expect(await ensureBaseline(connection, smallBaselineDir())).toBe('existing')
    expect(await migrate(connection, dir, quiet)).toEqual([])
    expect(await appliedIds(connection)).toEqual(['0001_a'])
    await connection.end()
  })

  it('upgrades an existing database that has no tracking table yet', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    await connection.query("CREATE TABLE users (id INT PRIMARY KEY, email VARCHAR(190) NOT NULL); INSERT INTO users VALUES (1, 'a@b.c');")
    const dir = folderWith({ '0001_a.sql': 'ALTER TABLE users ADD COLUMN nickname VARCHAR(50) NULL;' })

    expect(await ensureBaseline(connection, smallBaselineDir())).toBe('existing')
    expect(await migrate(connection, dir, quiet)).toEqual(['0001_a'])

    const [[user]] = await connection.query<RowDataPacket[]>('SELECT email, nickname FROM users WHERE id = 1')
    expect(user).toEqual({ email: 'a@b.c', nickname: null })
    await connection.end()
  })

  it('reloads a half-loaded regions table when no app tables exist yet', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    const baseline = folderWith({
      'regions.sql': "CREATE TABLE regions (code VARCHAR(13) PRIMARY KEY, name VARCHAR(100) NOT NULL);\nINSERT INTO regions VALUES\n('11','Aceh'),\n('12','Sumatera Utara');",
      'schema.sql': 'CREATE TABLE users (id INT PRIMARY KEY);\nCREATE TABLE settings (`key` VARCHAR(60) PRIMARY KEY);',
    })
    await connection.query("CREATE TABLE regions (code VARCHAR(13) PRIMARY KEY, name VARCHAR(100) NOT NULL); INSERT INTO regions VALUES ('11','Aceh');")

    expect(await ensureBaseline(connection, baseline)).toBe('created')

    const [[regions]] = await connection.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM regions')
    expect(regions.n).toBe(2)
    await connection.end()
  })

  it('stops with instructions when the schema was only partly created', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    const baseline = folderWith({
      'regions.sql': 'CREATE TABLE regions (code VARCHAR(13) PRIMARY KEY, name VARCHAR(100) NOT NULL);',
      'schema.sql': 'CREATE TABLE users (id INT PRIMARY KEY);\nCREATE TABLE settings (`key` VARCHAR(60) PRIMARY KEY);',
    })
    await connection.query('CREATE TABLE regions (code VARCHAR(13) PRIMARY KEY, name VARCHAR(100) NOT NULL); CREATE TABLE users (id INT PRIMARY KEY);')

    await expect(ensureBaseline(connection, baseline)).rejects.toThrow(/Incomplete baseline.*settings/)
    await connection.end()
  })

  it('refuses to continue when an applied migration file was edited', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    await ensureBaseline(connection, smallBaselineDir())
    await migrate(connection, folderWith({ '0001_a.sql': 'ALTER TABLE users ADD COLUMN a INT NULL;' }), quiet)

    const edited = folderWith({ '0001_a.sql': 'ALTER TABLE users ADD COLUMN b INT NULL;', '0002_c.sql': 'SELECT 1;' })

    await expect(migrate(connection, edited, quiet)).rejects.toThrow(/0001_a.*changed/)
    expect(await appliedIds(connection)).toEqual(['0001_a'])
    await connection.end()
  })

  it('stops at a failing migration without recording it or running later ones', async () => {
    const connection = await mysql.createConnection(settings(await freshDatabase()))
    await ensureBaseline(connection, smallBaselineDir())
    const dir = folderWith({
      '0001_ok.sql': 'ALTER TABLE users ADD COLUMN a INT NULL;',
      '0002_broken.sql': 'ALTER TABLE no_such_table ADD COLUMN b INT NULL;',
      '0003_later.sql': 'ALTER TABLE users ADD COLUMN c INT NULL;',
    })

    await expect(migrate(connection, dir, quiet)).rejects.toThrow(/0002_broken/)
    expect(await appliedIds(connection)).toEqual(['0001_ok'])
    await connection.end()
  })

  it('applies each migration once when two runners start at the same time', async () => {
    const database = await freshDatabase()
    const first = await mysql.createConnection(settings(database))
    const second = await mysql.createConnection(settings(database))
    await ensureBaseline(first, smallBaselineDir())
    const dir = folderWith({ '0001_a.sql': 'ALTER TABLE users ADD COLUMN a INT NULL;', '0002_b.sql': 'ALTER TABLE users ADD COLUMN b INT NULL;' })

    const [one, two] = await Promise.all([migrate(first, dir, quiet), migrate(second, dir, quiet)])

    expect([...one, ...two].sort()).toEqual(['0001_a', '0002_b'])
    expect(await appliedIds(first)).toEqual(['0001_a', '0002_b'])
    await first.end()
    await second.end()
  })
})
