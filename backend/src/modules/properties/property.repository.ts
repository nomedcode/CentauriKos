import { execute, query, queryOne, queryValue } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import { OCCUPYING_STATUSES_SQL } from '#/modules/bookings/booking.constants.ts'
import type { Kos, KosFields, KosStatus, KosType } from './property.types.ts'

export type SearchSort = 'termurah' | 'termahal' | 'rating' | 'terbaru'

export interface SearchFilters {
  search: string
  city: string
  type: KosType | null
  facilityIds: number[]
  minPrice: number
  maxPrice: number
  availableOnly: boolean
  sort: SearchSort
  viewerId: number
}

export interface SearchRow {
  id: number
  name: string
  type: KosType
  address: string
  city: string
  district: string | null
  created_at: string
  min_price: number
  available_units: number
  cover: string | null
  rating: string | null
  review_count: number
  is_favorite: number
}

export interface KosWithOwner extends Kos {
  owner_name: string
  owner_avatar: string | null
  owner_active: number
  owner_since: string
}

export interface CityRow {
  city: string
  count: number
  min_price: number
  cover: string | null
}

export interface FavoriteKosRow {
  id: number
  name: string
  type: KosType
  address: string
  city: string
  district: string | null
  status: KosStatus
  min_price: number | null
  cover: string | null
  rating: string | null
  review_count: number
}

const SORT_SQL: Record<SearchSort, string> = {
  termurah: 'min_price ASC',
  termahal: 'min_price DESC',
  rating: 'rating DESC, review_count DESC',
  terbaru: 'k.created_at DESC',
}

const COVER_SUBQUERY = '(SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1)'

/** Builds the grouped search query and its parameters (used for both the count and the page). */
function buildSearchQuery(filters: SearchFilters): { sql: string; params: SqlValue[] } {
  const where = ["k.status = 'active'", 'u.is_active = 1']
  const having: string[] = []
  const whereParams: SqlValue[] = []
  const havingParams: SqlValue[] = []

  if (filters.search !== '') {
    const term = `%${filters.search}%`
    where.push('(k.name LIKE ? OR k.address LIKE ? OR k.village LIKE ? OR k.district LIKE ? OR k.city LIKE ?)')
    whereParams.push(term, term, term, term, term)
  }
  if (filters.city !== '') {
    where.push('k.city = ?')
    whereParams.push(filters.city)
  }
  if (filters.type) {
    where.push('k.type = ?')
    whereParams.push(filters.type)
  }
  if (filters.facilityIds.length > 0) {
    // Only kos that have every selected facility.
    where.push('k.id IN (SELECT kos_id FROM kos_facilities WHERE facility_id IN (?) GROUP BY kos_id HAVING COUNT(*) = ?)')
    whereParams.push(filters.facilityIds, filters.facilityIds.length)
  }
  if (filters.minPrice > 0) {
    having.push('min_price >= ?')
    havingParams.push(filters.minPrice)
  }
  if (filters.maxPrice > 0) {
    having.push('min_price <= ?')
    havingParams.push(filters.maxPrice)
  }
  if (filters.availableOnly) {
    having.push('available_units > 0')
  }

  const sql = `
    SELECT k.id, k.name, k.type, k.address, k.city, k.district, k.created_at,
      MIN(r.price_monthly) AS min_price,
      CAST(SUM(r.total_units) AS SIGNED) - (
        SELECT COUNT(*) FROM bookings b
        WHERE b.kos_id = k.id AND b.status IN ${OCCUPYING_STATUSES_SQL} AND b.end_date > CURDATE()
      ) AS available_units,
      ${COVER_SUBQUERY} AS cover,
      (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.kos_id = k.id) AS rating,
      (SELECT COUNT(*) FROM reviews rv WHERE rv.kos_id = k.id) AS review_count,
      EXISTS(SELECT 1 FROM favorites fv WHERE fv.user_id = ? AND fv.kos_id = k.id) AS is_favorite
    FROM kos k
    JOIN users u ON u.id = k.owner_id
    JOIN room_types r ON r.kos_id = k.id AND r.is_deleted = 0
    WHERE ${where.join(' AND ')}
    GROUP BY k.id
    ${having.length > 0 ? 'HAVING ' + having.join(' AND ') : ''}`

  return { sql, params: [filters.viewerId, ...whereParams, ...havingParams] }
}

export const propertyRepository = {
  async countSearch(filters: SearchFilters): Promise<number> {
    const { sql, params } = buildSearchQuery(filters)
    return Number(await queryValue(`SELECT COUNT(*) FROM (${sql}) t`, params))
  },

  search(filters: SearchFilters, limit: number, offset: number): Promise<SearchRow[]> {
    const { sql, params } = buildSearchQuery(filters)
    return query<SearchRow>(`${sql} ORDER BY ${SORT_SQL[filters.sort]} LIMIT ? OFFSET ?`, [...params, limit, offset])
  },

  findWithOwner(id: number): Promise<KosWithOwner | null> {
    return queryOne<KosWithOwner>(
      `SELECT k.*, u.name AS owner_name, u.avatar AS owner_avatar, u.is_active AS owner_active, u.created_at AS owner_since
       FROM kos k
       JOIN users u ON u.id = k.owner_id
       WHERE k.id = ?`,
      [id],
    )
  },

  /** Cities that have at least one listed kos, with the count and cheapest room. */
  findCities(): Promise<CityRow[]> {
    return query<CityRow>(
      `SELECT k.city, COUNT(DISTINCT k.id) AS count, MIN(r.price_monthly) AS min_price,
         (SELECT p.path FROM kos_photos p JOIN kos k2 ON k2.id = p.kos_id
          WHERE k2.city = k.city AND k2.status = 'active'
          ORDER BY p.sort_order, p.id LIMIT 1) AS cover
       FROM kos k
       JOIN users u ON u.id = k.owner_id AND u.is_active = 1
       JOIN room_types r ON r.kos_id = k.id AND r.is_deleted = 0
       WHERE k.status = 'active'
       GROUP BY k.city
       ORDER BY count DESC, k.city`,
    )
  },

  findFavoritesOf(userId: number): Promise<FavoriteKosRow[]> {
    return query<FavoriteKosRow>(
      `SELECT k.id, k.name, k.type, k.address, k.city, k.district, k.status,
         (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
         ${COVER_SUBQUERY} AS cover,
         (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.kos_id = k.id) AS rating,
         (SELECT COUNT(*) FROM reviews rv WHERE rv.kos_id = k.id) AS review_count
       FROM favorites f
       JOIN kos k ON k.id = f.kos_id
       WHERE f.user_id = ? AND k.status = 'active'
       ORDER BY f.created_at DESC`,
      [userId],
    )
  },

  async isActive(id: number): Promise<boolean> {
    return (await queryValue("SELECT id FROM kos WHERE id = ? AND status = 'active'", [id])) !== null
  },

  findOwned(id: number, ownerId: number): Promise<Kos | null> {
    return queryOne<Kos>('SELECT * FROM kos WHERE id = ? AND owner_id = ?', [id, ownerId])
  },

  async isOwnedBy(id: number, ownerId: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [id, ownerId])) !== null
  },

  /** The owner's kos with cover, prices, unit counts and pending bookings. */
  findAllForOwner(ownerId: number): Promise<Record<string, unknown>[]> {
    return query<Record<string, unknown>>(
      `SELECT k.*,
         ${COVER_SUBQUERY} AS cover,
         (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
         (SELECT COALESCE(SUM(r.total_units), 0) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS total_units,
         (SELECT COUNT(*) FROM bookings b
          WHERE b.kos_id = k.id AND b.status IN ${OCCUPYING_STATUSES_SQL} AND b.end_date > CURDATE()) AS occupied_units,
         (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'pending') AS pending_bookings
       FROM kos k
       WHERE k.owner_id = ?
       ORDER BY k.created_at DESC`,
      [ownerId],
    )
  },

  async create(ownerId: number, fields: KosFields, status: KosStatus): Promise<number> {
    const result = await execute(
      `INSERT INTO kos (name, type, description, rules, address, province, city, district, village, postal_code, region_code, status, owner_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        fields.name,
        fields.type,
        fields.description,
        fields.rules,
        fields.address,
        fields.province,
        fields.city,
        fields.district,
        fields.village,
        fields.postalCode,
        fields.regionCode,
        status,
        ownerId,
      ],
    )
    return result.insertId
  },

  async update(id: number, fields: KosFields, status: KosStatus): Promise<void> {
    await execute(
      `UPDATE kos
       SET name = ?, type = ?, description = ?, rules = ?, address = ?, province = ?, city = ?, district = ?,
           village = ?, postal_code = ?, region_code = ?, status = ?
       WHERE id = ?`,
      [
        fields.name,
        fields.type,
        fields.description,
        fields.rules,
        fields.address,
        fields.province,
        fields.city,
        fields.district,
        fields.village,
        fields.postalCode,
        fields.regionCode,
        status,
        id,
      ],
    )
  },

  async delete(id: number): Promise<void> {
    await execute('DELETE FROM kos WHERE id = ?', [id])
  },

  async hasBookings(id: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM bookings WHERE kos_id = ? LIMIT 1', [id])) !== null
  },

  findAllForAdmin(search: string): Promise<Record<string, unknown>[]> {
    const params: SqlValue[] = []
    let where = ''
    if (search !== '') {
      where = 'WHERE k.name LIKE ? OR k.city LIKE ? OR u.name LIKE ?'
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    return query<Record<string, unknown>>(
      `SELECT k.id, k.name, k.type, k.city, k.status, k.created_at, u.name AS owner_name, u.email AS owner_email,
         (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'paid') AS paid_bookings
       FROM kos k
       JOIN users u ON u.id = k.owner_id
       ${where}
       ORDER BY k.created_at DESC
       LIMIT 500`,
      params,
    )
  },

  async updateStatus(id: number, status: KosStatus): Promise<void> {
    await execute('UPDATE kos SET status = ? WHERE id = ?', [status, id])
  },

  async countActive(): Promise<number> {
    return Number(await queryValue("SELECT COUNT(*) FROM kos WHERE status = 'active'"))
  },

  async countForOwner(ownerId: number): Promise<number> {
    return Number(await queryValue('SELECT COUNT(*) FROM kos WHERE owner_id = ?', [ownerId]))
  },
}
