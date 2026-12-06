import { execute, query, queryValue } from '#/db/query.ts'

export interface Facility {
  id: number
  name: string
  icon: string
}

export interface KosFacility {
  kosId: number
  name: string
  icon: string
}

interface KosFacilityRow {
  kos_id: number
  name: string
  icon: string
}

export const facilityRepository = {
  findAll(): Promise<Facility[]> {
    return query<Facility>('SELECT id, name, icon FROM facilities ORDER BY name')
  },

  findForKos(kosId: number): Promise<Facility[]> {
    return query<Facility>(
      `SELECT f.id, f.name, f.icon
       FROM kos_facilities kf
       JOIN facilities f ON f.id = kf.facility_id
       WHERE kf.kos_id = ?
       ORDER BY f.name`,
      [kosId],
    )
  },

  async findForKosList(kosIds: number[]): Promise<KosFacility[]> {
    if (kosIds.length === 0) {
      return []
    }
    const rows = await query<KosFacilityRow>(
      `SELECT kf.kos_id, f.name, f.icon
       FROM kos_facilities kf
       JOIN facilities f ON f.id = kf.facility_id
       WHERE kf.kos_id IN (?)
       ORDER BY f.name`,
      [kosIds],
    )
    return rows.map((row) => ({ kosId: row.kos_id, name: row.name, icon: row.icon }))
  },

  async nameTakenByOther(name: string, exceptId: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM facilities WHERE name = ? AND id <> ?', [name, exceptId])) !== null
  },

  async create(name: string, icon: string): Promise<void> {
    await execute('INSERT INTO facilities (name, icon) VALUES (?, ?)', [name, icon])
  },

  async update(id: number, name: string, icon: string): Promise<void> {
    await execute('UPDATE facilities SET name = ?, icon = ? WHERE id = ?', [name, icon, id])
  },

  async delete(id: number): Promise<void> {
    await execute('DELETE FROM facilities WHERE id = ?', [id])
  },

  /** Replaces the facility list of a kos. Unknown ids are ignored. */
  async replaceForKos(kosId: number, facilityIds: number[]): Promise<void> {
    await execute('DELETE FROM kos_facilities WHERE kos_id = ?', [kosId])
    if (facilityIds.length > 0) {
      await execute('INSERT INTO kos_facilities (kos_id, facility_id) SELECT ?, id FROM facilities WHERE id IN (?)', [kosId, facilityIds])
    }
  },
}
