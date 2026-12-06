import { execute, query } from '#/db/query.ts'

export const settingsRepository = {
  async findAll(): Promise<Record<string, string>> {
    const rows = await query<{ key: string; value: string }>('SELECT `key`, value FROM settings')
    return Object.fromEntries(rows.map((row) => [row.key, row.value]))
  },

  async save(key: string, value: string): Promise<void> {
    await execute('INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [key, value])
  },
}
