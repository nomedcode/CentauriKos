import { execute, query, queryNumber, queryOne, queryValue } from '#/db/query.ts'

export interface KosPhoto {
  id: number
  kos_id: number
  path: string
  sort_order: number
}

export const photoRepository = {
  findForKos(kosId: number): Promise<Pick<KosPhoto, 'id' | 'path'>[]> {
    return query<Pick<KosPhoto, 'id' | 'path'>>('SELECT id, path FROM kos_photos WHERE kos_id = ? ORDER BY sort_order, id', [kosId])
  },

  async findPathsForKos(kosId: number): Promise<string[]> {
    const rows = await query<{ path: string }>('SELECT path FROM kos_photos WHERE kos_id = ?', [kosId])
    return rows.map((row) => row.path)
  },

  countForKos(kosId: number): Promise<number> {
    return queryNumber('SELECT COUNT(*) FROM kos_photos WHERE kos_id = ?', [kosId])
  },

  nextSortOrder(kosId: number): Promise<number> {
    return queryNumber('SELECT COALESCE(MAX(sort_order), 0) + 1 FROM kos_photos WHERE kos_id = ?', [kosId])
  },

  async pathInUse(path: string): Promise<boolean> {
    return (await queryValue('SELECT id FROM kos_photos WHERE path = ? LIMIT 1', [path])) !== null
  },

  async create(kosId: number, path: string, sortOrder: number): Promise<number> {
    const result = await execute('INSERT INTO kos_photos (kos_id, path, sort_order) VALUES (?, ?, ?)', [kosId, path, sortOrder])
    return result.insertId
  },

  findOwned(photoId: number, ownerId: number): Promise<KosPhoto | null> {
    return queryOne<KosPhoto>(
      `SELECT p.*
       FROM kos_photos p
       JOIN kos k ON k.id = p.kos_id
       WHERE p.id = ? AND k.owner_id = ?`,
      [photoId, ownerId],
    )
  },

  async delete(photoId: number): Promise<void> {
    await execute('DELETE FROM kos_photos WHERE id = ?', [photoId])
  },

  async updateSortOrder(photoId: number, kosId: number, sortOrder: number): Promise<void> {
    await execute('UPDATE kos_photos SET sort_order = ? WHERE id = ? AND kos_id = ?', [sortOrder, photoId, kosId])
  },
}
