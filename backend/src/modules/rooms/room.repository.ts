import { execute, query, queryNumber, queryOne, queryValue } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import { OCCUPYING_STATUSES_SQL } from '#/modules/bookings/booking.constants.ts'

/** A room type of a kos (a row of the `room_types` table). */
export interface RoomType {
  id: number
  kosId: number
  name: string
  size: string | null
  description: string | null
  priceMonthly: number
  totalUnits: number
  isDeleted: number
}

export interface RoomFields {
  name: string
  size: string | null
  description: string | null
  priceMonthly: number
  totalUnits: number
}

/** A row of the `room_types` table, as returned by `SELECT *`. */
interface RoomTypeRow {
  id: number
  kos_id: number
  name: string
  size: string | null
  description: string | null
  price_monthly: number
  total_units: number
  is_deleted: number
}

function toRoomType(row: RoomTypeRow): RoomType {
  return {
    id: row.id,
    kosId: row.kos_id,
    name: row.name,
    size: row.size,
    description: row.description,
    priceMonthly: row.price_monthly,
    totalUnits: row.total_units,
    isDeleted: row.is_deleted,
  }
}

async function findOneRoomType(sql: string, params: SqlValue[]): Promise<RoomType | null> {
  const row = await queryOne<RoomTypeRow>(sql, params)
  return row ? toRoomType(row) : null
}

export const roomRepository = {
  async findForKos(kosId: number): Promise<RoomType[]> {
    const rows = await query<RoomTypeRow>('SELECT * FROM room_types WHERE kos_id = ? AND is_deleted = 0 ORDER BY price_monthly', [kosId])
    return rows.map(toRoomType)
  },

  /** Number of units taken by bookings that are awaiting payment or paid and not yet ended. */
  countOccupiedUnits(roomTypeId: number): Promise<number> {
    return queryNumber(
      `SELECT COUNT(*) FROM bookings
       WHERE room_type_id = ? AND status IN ${OCCUPYING_STATUSES_SQL} AND end_date > CURDATE()`,
      [roomTypeId],
    )
  },

  /** A room type that can be booked right now: not deleted, kos active, owner active. */
  findBookable(id: number): Promise<RoomType | null> {
    return findOneRoomType(
      `SELECT r.*
       FROM room_types r
       JOIN kos k ON k.id = r.kos_id
       JOIN users u ON u.id = k.owner_id
       WHERE r.id = ? AND r.is_deleted = 0 AND k.status = 'active' AND u.is_active = 1`,
      [id],
    )
  },

  /** A room type that can be priced: not deleted and its kos is active. */
  findQuotable(id: number): Promise<RoomType | null> {
    return findOneRoomType(
      `SELECT r.*
       FROM room_types r
       JOIN kos k ON k.id = r.kos_id
       WHERE r.id = ? AND r.is_deleted = 0 AND k.status = 'active'`,
      [id],
    )
  },

  /** Locks a room type row until the current transaction ends. */
  lockById(id: number): Promise<RoomType | null> {
    return findOneRoomType('SELECT * FROM room_types WHERE id = ? FOR UPDATE', [id])
  },

  findOwned(id: number, ownerId: number): Promise<RoomType | null> {
    return findOneRoomType(
      `SELECT r.*
       FROM room_types r
       JOIN kos k ON k.id = r.kos_id
       WHERE r.id = ? AND k.owner_id = ? AND r.is_deleted = 0`,
      [id, ownerId],
    )
  },

  async existsInKos(id: number, kosId: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM room_types WHERE id = ? AND kos_id = ? AND is_deleted = 0', [id, kosId])) !== null
  },

  async create(kosId: number, fields: RoomFields): Promise<number> {
    const result = await execute(
      'INSERT INTO room_types (name, size, description, price_monthly, total_units, kos_id) VALUES (?, ?, ?, ?, ?, ?)',
      [fields.name, fields.size, fields.description, fields.priceMonthly, fields.totalUnits, kosId],
    )
    return result.insertId
  },

  /** Returns the number of changed rows (0 when nothing changed or the room was not found). */
  async update(id: number, kosId: number, fields: RoomFields): Promise<number> {
    const result = await execute(
      `UPDATE room_types
       SET name = ?, size = ?, description = ?, price_monthly = ?, total_units = ?
       WHERE id = ? AND kos_id = ? AND is_deleted = 0`,
      [fields.name, fields.size, fields.description, fields.priceMonthly, fields.totalUnits, id, kosId],
    )
    return result.affectedRows
  },

  async softDelete(id: number): Promise<void> {
    await execute('UPDATE room_types SET is_deleted = 1 WHERE id = ?', [id])
  },

  /** True when the room has a pending booking or a booking that still holds a unit. */
  async hasActiveBookings(id: number): Promise<boolean> {
    const bookingId = await queryValue(
      `SELECT id FROM bookings
       WHERE room_type_id = ? AND (status = 'pending' OR (status IN ${OCCUPYING_STATUSES_SQL} AND end_date > CURDATE()))
       LIMIT 1`,
      [id],
    )
    return bookingId !== null
  },

  countTotalUnitsForOwner(ownerId: number): Promise<number> {
    return queryNumber(
      `SELECT COALESCE(SUM(r.total_units), 0)
       FROM room_types r
       JOIN kos k ON k.id = r.kos_id
       WHERE k.owner_id = ? AND r.is_deleted = 0`,
      [ownerId],
    )
  },
}
