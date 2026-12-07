import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Connection, RowDataPacket } from 'mysql2/promise'

/**
 * Forward-only SQL migrations.
 *
 * - `database/regions.sql` + `database/schema.sql` are the frozen baseline for a fresh database.
 * - Every later change is a file `database/migrations/NNNN_short_name.sql`, applied once in order
 *   and recorded in `schema_migrations` with a checksum. Never edit a file once it is merged.
 *
 * The connection must be opened with `multipleStatements: true` (only the migration runner does that,
 * never the app pool).
 */

export interface Migration {
  id: string
  sql: string
  checksum: string
}

const FILE_PATTERN = /^(\d{4})_[a-z0-9_]+\.sql$/
const LOCK_TIMEOUT_SECONDS = 120

/** SHA-256 of the SQL with line endings normalized, so a Windows (CRLF) checkout matches Linux. */
export function checksum(sql: string): string {
  return createHash('sha256').update(sql.replace(/\r\n/g, '\n')).digest('hex')
}

/** Reads `NNNN_name.sql` files from `dir`, sorted. Other files (README.md) are ignored. */
export function listMigrations(dir: string): Migration[] {
  if (!existsSync(dir)) {
    return []
  }

  const seenNumbers = new Map<string, string>()
  const migrations: Migration[] = []

  for (const file of readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()) {
    const match = FILE_PATTERN.exec(file)
    if (!match) {
      throw new Error(`Migration file "${file}" must be named NNNN_name.sql (4 digits, lowercase, underscores)`)
    }
    const previous = seenNumbers.get(match[1])
    if (previous) {
      throw new Error(`Migrations "${previous}" and "${file}" share number ${match[1]}; renumber the newer one`)
    }
    seenNumbers.set(match[1], file)

    const sql = readFileSync(join(dir, file), 'utf8')
    if (sql.trim() === '') {
      throw new Error(`Migration file "${file}" is empty`)
    }
    migrations.push({ id: file.replace(/\.sql$/, ''), sql, checksum: checksum(sql) })
  }

  return migrations
}

async function tableExists(connection: Connection, table: string): Promise<boolean> {
  const [rows] = await connection.query<RowDataPacket[]>(
    'SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?',
    [table],
  )
  return rows.length > 0
}

/** Runs `work` while holding a per-database named lock, so two runners never migrate at once. */
async function withMigrationLock<T>(connection: Connection, work: () => Promise<T>): Promise<T> {
  // MySQL lock names are limited to 64 characters, so hash the database name.
  const [[{ name }]] = await connection.query<RowDataPacket[]>("SELECT CONCAT('migrations_', MD5(DATABASE())) AS name")
  const [[{ locked }]] = await connection.query<RowDataPacket[]>('SELECT GET_LOCK(?, ?) AS locked', [name, LOCK_TIMEOUT_SECONDS])
  if (locked !== 1) {
    throw new Error('Another migration run holds the migration lock; try again when it has finished')
  }
  try {
    return await work()
  } finally {
    // Never hide the real error; the lock is released with the session anyway.
    await connection.query('SELECT RELEASE_LOCK(?)', [name]).catch(() => {})
  }
}

/** Rows in regions.sql (one "('code','name')" tuple per line). */
function expectedRegionRows(regionsSql: string): number {
  return regionsSql.split('\n').filter((line) => line.startsWith("('")).length
}

/** Name of the last table schema.sql creates; if it exists, every earlier CREATE ran. */
function lastBaselineTable(schemaSql: string): string {
  const tables = [...schemaSql.matchAll(/^CREATE TABLE `?(\w+)`?/gm)].map((match) => match[1])
  return tables.at(-1)!
}

async function regionRows(connection: Connection): Promise<number> {
  if (!(await tableExists(connection, 'regions'))) {
    return 0
  }
  const [[{ n }]] = await connection.query<RowDataPacket[]>('SELECT COUNT(*) AS n FROM regions')
  return Number(n)
}

/**
 * Creates the baseline tables on an empty database (`regions.sql`, then `schema.sql`).
 * A database that already has the `users` table is left alone, after checking the baseline is complete.
 * MySQL DDL is not transactional, so a run cut off midway can leave a partial baseline:
 * - before `users` exists there is no app data yet, so a half-loaded `regions` table is reloaded;
 * - after that, it stops with instructions instead of guessing.
 */
export async function ensureBaseline(connection: Connection, databaseDir: string): Promise<'created' | 'existing'> {
  const regionsSql = readFileSync(join(databaseDir, 'regions.sql'), 'utf8')
  const schemaSql = readFileSync(join(databaseDir, 'schema.sql'), 'utf8')
  const expectedRegions = expectedRegionRows(regionsSql)

  return withMigrationLock(connection, async () => {
    if (await tableExists(connection, 'users')) {
      const lastTable = lastBaselineTable(schemaSql)
      if (!(await tableExists(connection, lastTable)) || (await regionRows(connection)) < expectedRegions) {
        throw new Error(
          `Incomplete baseline: "users" exists but table "${lastTable}" or the regions data is missing. ` +
            'An earlier initialization was interrupted. If the database holds no data yet, drop and recreate it, then run again.',
        )
      }
      return 'existing'
    }

    if ((await tableExists(connection, 'regions')) && (await regionRows(connection)) < expectedRegions) {
      await connection.query('DROP TABLE regions') // reference data only; no app tables exist yet
    }
    if (!(await tableExists(connection, 'regions'))) {
      await connection.query(regionsSql)
    }
    await connection.query(schemaSql)
    return 'created'
  })
}

/** Applies pending migrations from `dir` in order. Returns the ids it applied. */
export async function migrate(connection: Connection, dir: string, log: (message: string) => void = console.log): Promise<string[]> {
  const migrations = listMigrations(dir)

  return withMigrationLock(connection, async () => {
    await connection.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         id VARCHAR(190) NOT NULL PRIMARY KEY,
         checksum CHAR(64) NOT NULL,
         applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    )

    const [rows] = await connection.query<RowDataPacket[]>('SELECT id, checksum FROM schema_migrations')
    const applied = new Map(rows.map((row) => [row.id as string, row.checksum as string]))
    const known = new Set(migrations.map((migration) => migration.id))

    for (const migration of migrations) {
      const recorded = applied.get(migration.id)
      if (recorded && recorded !== migration.checksum) {
        throw new Error(
          `Migration ${migration.id} has changed since it was applied. Restore the original file and put the change in a new migration.`,
        )
      }
    }
    for (const id of applied.keys()) {
      if (!known.has(id)) {
        log(`Warning: migration ${id} is recorded in the database but has no file here (applied from a newer branch?)`)
      }
    }

    const pending = migrations.filter((migration) => !applied.has(migration.id))
    for (const migration of pending) {
      log(`Applying migration ${migration.id}`)
      try {
        await connection.query(migration.sql)
      } catch (error) {
        throw new Error(
          `Migration ${migration.id} failed: ${(error as Error).message}. ` +
            'MySQL DDL is not transactional, so statements before the failing one may already be applied. ' +
            'See "Recovering from a failed migration" in docs/setup.md.',
        )
      }
      await connection.query('INSERT INTO schema_migrations (id, checksum) VALUES (?, ?)', [migration.id, migration.checksum])
    }

    if (pending.length === 0) {
      log('Database schema is up to date')
    }
    return pending.map((migration) => migration.id)
  })
}
