import { execute, query, queryOne, queryValue } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import type { ColumnFilterClause } from '#/helpers/column-filters.ts'
import { OCCUPYING_STATUSES_SQL } from '#/modules/bookings/booking.constants.ts'
import type { Kos, KosFields, KosStatus, KosType } from './property.types.ts'

export type SearchSort = 'termurah' | 'termahal' | 'rating' | 'terbaru'

export interface CityFilters {
  search: string
  limit: number
}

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

export interface KosSearchResult {
  id: number
  name: string
  type: KosType
  address: string
  city: string
  district: string | null
  createdAt: Date
  minPrice: number
  availableUnits: number
  cover: string | null
  rating: string | null
  reviewCount: number
  isFavorite: number
}

export interface KosWithOwner extends Kos {
  ownerName: string
  ownerAvatar: string | null
  ownerActive: number
  ownerSince: Date
}

export interface CitySummary {
  city: string
  count: number
  minPrice: number
  cover: string | null
}

export interface OwnerKosListItem extends Kos {
  cover: string | null
  minPrice: number | null
  totalUnits: number
  occupiedUnits: number
  pendingBookings: number
}

export interface AdminKosListItem {
  id: number
  name: string
  type: KosType
  city: string
  status: KosStatus
  createdAt: Date
  ownerName: string
  ownerEmail: string
  paidBookings: number
}

export interface FavoriteKos {
  id: number
  name: string
  type: KosType
  address: string
  city: string
  district: string | null
  status: KosStatus
  minPrice: number | null
  cover: string | null
  rating: string | null
  reviewCount: number
}

/** A row of the `kos` table, as returned by `SELECT *`. */
interface KosRow {
  id: number
  owner_id: number
  name: string
  type: KosType
  description: string | null
  rules: string | null
  address: string
  province: string | null
  city: string
  district: string | null
  village: string | null
  postal_code: string | null
  region_code: string | null
  status: KosStatus
  created_at: Date
  updated_at: Date
}

interface KosWithOwnerRow extends KosRow {
  owner_name: string
  owner_avatar: string | null
  owner_active: number
  owner_since: Date
}

interface OwnerKosListRow extends KosRow {
  cover: string | null
  min_price: number | null
  total_units: string
  occupied_units: number
  pending_bookings: number
}

interface AdminKosListRow {
  id: number
  name: string
  type: KosType
  city: string
  status: KosStatus
  created_at: Date
  owner_name: string
  owner_email: string
  paid_bookings: number
}

interface SearchResultRow {
  id: number
  name: string
  type: KosType
  address: string
  city: string
  district: string | null
  created_at: Date
  min_price: number
  available_units: number
  cover: string | null
  rating: string | null
  review_count: number
  is_favorite: number
}

interface CitySummaryRow {
  city: string
  count: number
  min_price: number
  cover: string | null
}

interface FavoriteKosRow {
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

function toKos(row: KosRow): Kos {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    type: row.type,
    description: row.description,
    rules: row.rules,
    address: row.address,
    province: row.province,
    city: row.city,
    district: row.district,
    village: row.village,
    postalCode: row.postal_code,
    regionCode: row.region_code,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function toKosWithOwner(row: KosWithOwnerRow): KosWithOwner {
  return {
    ...toKos(row),
    ownerName: row.owner_name,
    ownerAvatar: row.owner_avatar,
    ownerActive: row.owner_active,
    ownerSince: row.owner_since,
  }
}

function toOwnerKosListItem(row: OwnerKosListRow): OwnerKosListItem {
  return {
    ...toKos(row),
    cover: row.cover,
    minPrice: row.min_price,
    totalUnits: Number(row.total_units),
    occupiedUnits: row.occupied_units,
    pendingBookings: row.pending_bookings,
  }
}

function toAdminKosListItem(row: AdminKosListRow): AdminKosListItem {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    city: row.city,
    status: row.status,
    createdAt: row.created_at,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    paidBookings: row.paid_bookings,
  }
}

function toSearchResult(row: SearchResultRow): KosSearchResult {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    createdAt: row.created_at,
    minPrice: row.min_price,
    availableUnits: row.available_units,
    cover: row.cover,
    rating: row.rating,
    reviewCount: row.review_count,
    isFavorite: row.is_favorite,
  }
}

function toCitySummary(row: CitySummaryRow): CitySummary {
  return {
    city: row.city,
    count: row.count,
    minPrice: row.min_price,
    cover: row.cover,
  }
}

function toFavoriteKos(row: FavoriteKosRow): FavoriteKos {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    status: row.status,
    minPrice: row.min_price,
    cover: row.cover,
    rating: row.rating,
    reviewCount: row.review_count,
  }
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

export interface AdminKosFilters {
  search: string
  /** Per-column filters from `readColumnFilters`. */
  columns: ColumnFilterClause
}

/** WHERE clause of the admin kos list (aliases k and u): name, city or owner search plus column filters. */
function adminKosWhere(filters: AdminKosFilters): { where: string; params: SqlValue[] } {
  const where: string[] = []
  const params: SqlValue[] = []
  if (filters.search !== '') {
    const term = `%${filters.search}%`
    where.push('(k.name LIKE ? OR k.city LIKE ? OR u.name LIKE ?)')
    params.push(term, term, term)
  }
  where.push(...filters.columns.conditions)
  params.push(...filters.columns.params)
  return { where: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '', params }
}

export const propertyRepository = {
  async countSearch(filters: SearchFilters): Promise<number> {
    const { sql, params } = buildSearchQuery(filters)
    return Number(await queryValue(`SELECT COUNT(*) FROM (${sql}) t`, params))
  },

  async search(filters: SearchFilters, page: PageRequest): Promise<KosSearchResult[]> {
    const { sql, params } = buildSearchQuery(filters)
    const rows = await query<SearchResultRow>(`${sql} ORDER BY ${SORT_SQL[filters.sort]} LIMIT ? OFFSET ?`, [
      ...params,
      page.limit,
      page.offset,
    ])
    return rows.map(toSearchResult)
  },

  async findWithOwner(id: number): Promise<KosWithOwner | null> {
    const row = await queryOne<KosWithOwnerRow>(
      `SELECT k.*, u.name AS owner_name, u.avatar AS owner_avatar, u.is_active AS owner_active, u.created_at AS owner_since
       FROM kos k
       JOIN users u ON u.id = k.owner_id
       WHERE k.id = ?`,
      [id],
    )
    return row ? toKosWithOwner(row) : null
  },

  /** Cities that have at least one listed kos, with the count and cheapest room. Most kos first. */
  async findCities(filters: CityFilters): Promise<CitySummary[]> {
    const params: SqlValue[] = []
    let search = ''
    if (filters.search !== '') {
      search = 'AND k.city LIKE ?'
      params.push(`%${filters.search}%`)
    }
    params.push(filters.limit)

    const rows = await query<CitySummaryRow>(
      `SELECT k.city, COUNT(DISTINCT k.id) AS count, MIN(r.price_monthly) AS min_price,
         (SELECT p.path FROM kos_photos p JOIN kos k2 ON k2.id = p.kos_id
          WHERE k2.city = k.city AND k2.status = 'active'
          ORDER BY p.sort_order, p.id LIMIT 1) AS cover
       FROM kos k
       JOIN users u ON u.id = k.owner_id AND u.is_active = 1
       JOIN room_types r ON r.kos_id = k.id AND r.is_deleted = 0
       WHERE k.status = 'active' ${search}
       GROUP BY k.city
       ORDER BY count DESC, k.city
       LIMIT ?`,
      params,
    )
    return rows.map(toCitySummary)
  },

  async countFavoritesOf(userId: number): Promise<number> {
    return Number(
      await queryValue(
        `SELECT COUNT(*) FROM favorites f JOIN kos k ON k.id = f.kos_id WHERE f.user_id = ? AND k.status = 'active'`,
        [userId],
      ),
    )
  },

  async findFavoritesOf(userId: number, page: PageRequest): Promise<FavoriteKos[]> {
    const rows = await query<FavoriteKosRow>(
      `SELECT k.id, k.name, k.type, k.address, k.city, k.district, k.status,
         (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
         ${COVER_SUBQUERY} AS cover,
         (SELECT ROUND(AVG(rv.rating), 1) FROM reviews rv WHERE rv.kos_id = k.id) AS rating,
         (SELECT COUNT(*) FROM reviews rv WHERE rv.kos_id = k.id) AS review_count
       FROM favorites f
       JOIN kos k ON k.id = f.kos_id
       WHERE f.user_id = ? AND k.status = 'active'
       ORDER BY f.created_at DESC, f.kos_id DESC
       LIMIT ? OFFSET ?`,
      [userId, page.limit, page.offset],
    )
    return rows.map(toFavoriteKos)
  },

  async isActive(id: number): Promise<boolean> {
    return (await queryValue("SELECT id FROM kos WHERE id = ? AND status = 'active'", [id])) !== null
  },

  async findOwned(id: number, ownerId: number): Promise<Kos | null> {
    const row = await queryOne<KosRow>('SELECT * FROM kos WHERE id = ? AND owner_id = ?', [id, ownerId])
    return row ? toKos(row) : null
  },

  async isOwnedBy(id: number, ownerId: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM kos WHERE id = ? AND owner_id = ?', [id, ownerId])) !== null
  },

  /** The owner's kos with cover, prices, unit counts and pending bookings. */
  async findAllForOwner(ownerId: number, page: PageRequest): Promise<OwnerKosListItem[]> {
    const rows = await query<OwnerKosListRow>(
      `SELECT k.*,
         ${COVER_SUBQUERY} AS cover,
         (SELECT MIN(r.price_monthly) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS min_price,
         (SELECT COALESCE(SUM(r.total_units), 0) FROM room_types r WHERE r.kos_id = k.id AND r.is_deleted = 0) AS total_units,
         (SELECT COUNT(*) FROM bookings b
          WHERE b.kos_id = k.id AND b.status IN ${OCCUPYING_STATUSES_SQL} AND b.end_date > CURDATE()) AS occupied_units,
         (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'pending') AS pending_bookings
       FROM kos k
       WHERE k.owner_id = ?
       ORDER BY k.created_at DESC, k.id DESC
       LIMIT ? OFFSET ?`,
      [ownerId, page.limit, page.offset],
    )
    return rows.map(toOwnerKosListItem)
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

  async countForAdmin(filters: AdminKosFilters): Promise<number> {
    const { where, params } = adminKosWhere(filters)
    return Number(await queryValue(`SELECT COUNT(*) FROM kos k JOIN users u ON u.id = k.owner_id ${where}`, params))
  },

  /** `sort` is an ORDER BY clause built by `readSort`. */
  async findAllForAdmin(filters: AdminKosFilters, page: PageRequest, sort: string): Promise<AdminKosListItem[]> {
    const { where, params } = adminKosWhere(filters)
    const rows = await query<AdminKosListRow>(
      `SELECT k.id, k.name, k.type, k.city, k.status, k.created_at, u.name AS owner_name, u.email AS owner_email,
         (SELECT COUNT(*) FROM bookings b WHERE b.kos_id = k.id AND b.status = 'paid') AS paid_bookings
       FROM kos k
       JOIN users u ON u.id = k.owner_id
       ${where}
       ORDER BY ${sort}
       LIMIT ? OFFSET ?`,
      [...params, page.limit, page.offset],
    )
    return rows.map(toAdminKosListItem)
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
