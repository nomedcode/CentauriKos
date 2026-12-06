import { execute, queryValue } from '#/db/query.ts'

export const favoriteRepository = {
  async exists(userId: number, kosId: number): Promise<boolean> {
    return (await queryValue('SELECT 1 FROM favorites WHERE user_id = ? AND kos_id = ?', [userId, kosId])) !== null
  },

  async add(userId: number, kosId: number): Promise<void> {
    await execute('INSERT INTO favorites (user_id, kos_id) VALUES (?, ?)', [userId, kosId])
  },

  async remove(userId: number, kosId: number): Promise<void> {
    await execute('DELETE FROM favorites WHERE user_id = ? AND kos_id = ?', [userId, kosId])
  },
}
