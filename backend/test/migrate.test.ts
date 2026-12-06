import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checksum, listMigrations } from '../src/db/migrate.ts'

function dirWith(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'migrations-'))
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content)
  }
  return dir
}

describe('listMigrations', () => {
  it('returns migrations in numeric order with their ids', () => {
    const dir = dirWith({ '0002_add_index.sql': 'B', '0001_add_column.sql': 'A', 'README.md': 'ignored' })

    expect(listMigrations(dir).map((m) => m.id)).toEqual(['0001_add_column', '0002_add_index'])
  })

  it('returns an empty list when the folder does not exist', () => {
    expect(listMigrations(join(tmpdir(), 'no-such-migrations-dir'))).toEqual([])
  })

  it('rejects a .sql file that does not follow NNNN_name.sql', () => {
    const dir = dirWith({ 'add-column.sql': 'A' })

    expect(() => listMigrations(dir)).toThrow(/NNNN_name\.sql/)
  })

  it('rejects two migrations with the same number', () => {
    const dir = dirWith({ '0001_a.sql': 'A', '0001_b.sql': 'B' })

    expect(() => listMigrations(dir)).toThrow(/0001/)
  })

  it('rejects an empty migration', () => {
    const dir = dirWith({ '0001_empty.sql': '  \n' })

    expect(() => listMigrations(dir)).toThrow(/empty/)
  })
})

describe('checksum', () => {
  it('ignores CRLF vs LF so Windows checkouts match Linux deploys', () => {
    expect(checksum('ALTER TABLE a;\r\nSELECT 1;\r\n')).toBe(checksum('ALTER TABLE a;\nSELECT 1;\n'))
  })

  it('changes when the SQL changes', () => {
    expect(checksum('SELECT 1;')).not.toBe(checksum('SELECT 2;'))
  })
})
