import { execute, query, queryNumber, queryOne, queryValue } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import type { BookingStatus } from './booking.constants.ts'
import type { Booking, BookingDetail, BookingListFilters, NewBooking } from './booking.types.ts'

const BOOKING_SELECT = `
  SELECT b.*, k.name AS kos_name, k.city AS kos_city, k.address AS kos_address, k.owner_id,
    r.name AS room_name, s.name AS seeker_name, s.email AS seeker_email, s.phone AS seeker_phone,
    o.name AS owner_name, o.phone AS owner_phone,
    (SELECT p.path FROM kos_photos p WHERE p.kos_id = k.id ORDER BY p.sort_order, p.id LIMIT 1) AS cover,
    (SELECT rv.id FROM reviews rv WHERE rv.booking_id = b.id) AS review_id
  FROM bookings b
  JOIN kos k ON k.id = b.kos_id
  JOIN room_types r ON r.id = b.room_type_id
  JOIN users s ON s.id = b.seeker_id
  JOIN users o ON o.id = k.owner_id`

/** A row of the `bookings` table, as returned by `SELECT *`. */
interface BookingRow {
  id: number
  code: string
  seeker_id: number
  kos_id: number
  room_type_id: number
  start_date: string
  months: number
  end_date: string
  price_monthly: number
  subtotal: number
  fee_percent: string
  platform_fee: number
  total: number
  status: BookingStatus
  note: string | null
  reject_reason: string | null
  approved_at: Date | null
  payment_due_at: Date | null
  paid_at: Date | null
  created_at: Date
}

/** A row returned by BOOKING_SELECT. */
interface BookingDetailRow extends BookingRow {
  kos_name: string
  kos_city: string
  kos_address: string
  owner_id: number
  room_name: string
  seeker_name: string
  seeker_email: string
  seeker_phone: string | null
  owner_name: string
  owner_phone: string | null
  cover: string | null
  review_id: number | null
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    code: row.code,
    seekerId: row.seeker_id,
    kosId: row.kos_id,
    roomTypeId: row.room_type_id,
    startDate: row.start_date,
    months: row.months,
    endDate: row.end_date,
    priceMonthly: row.price_monthly,
    subtotal: row.subtotal,
    feePercent: row.fee_percent,
    platformFee: row.platform_fee,
    total: row.total,
    status: row.status,
    note: row.note,
    rejectReason: row.reject_reason,
    approvedAt: row.approved_at,
    paymentDueAt: row.payment_due_at,
    paidAt: row.paid_at,
    createdAt: row.created_at,
  }
}

function toBookingDetail(row: BookingDetailRow): BookingDetail {
  return {
    ...toBooking(row),
    kosName: row.kos_name,
    kosCity: row.kos_city,
    kosAddress: row.kos_address,
    ownerId: row.owner_id,
    roomName: row.room_name,
    seekerName: row.seeker_name,
    seekerEmail: row.seeker_email,
    seekerPhone: row.seeker_phone,
    ownerName: row.owner_name,
    ownerPhone: row.owner_phone,
    cover: row.cover,
    reviewId: row.review_id,
  }
}

/** WHERE clause of the booking list (uses the aliases b, k, r and s). */
function bookingListWhere(filters: BookingListFilters): { whereSql: string; params: SqlValue[] } {
  const where: string[] = []
  const params: SqlValue[] = []

  if (filters.seekerId) {
    where.push('b.seeker_id = ?')
    params.push(filters.seekerId)
  }
  if (filters.ownerId) {
    where.push('k.owner_id = ?')
    params.push(filters.ownerId)
  }
  if (filters.status) {
    where.push('b.status = ?')
    params.push(filters.status)
  }
  if (filters.kosId) {
    where.push('b.kos_id = ?')
    params.push(filters.kosId)
  }
  if (filters.search !== '') {
    const term = `%${filters.search}%`
    where.push('(b.code LIKE ? OR k.name LIKE ? OR s.name LIKE ?)')
    params.push(term, term, term)
  }

  where.push(...filters.columns.conditions)
  params.push(...filters.columns.params)

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : ''
  return { whereSql, params }
}

export const bookingRepository = {
  async findDetailedById(id: number): Promise<BookingDetail | null> {
    const row = await queryOne<BookingDetailRow>(`${BOOKING_SELECT} WHERE b.id = ?`, [id])
    return row ? toBookingDetail(row) : null
  },

  async count(filters: BookingListFilters): Promise<number> {
    const { whereSql, params } = bookingListWhere(filters)
    return queryNumber(
      `SELECT COUNT(*) FROM bookings b JOIN kos k ON k.id = b.kos_id JOIN room_types r ON r.id = b.room_type_id JOIN users s ON s.id = b.seeker_id ${whereSql}`,
      params,
    )
  },

  /** `sort` is an ORDER BY clause built by `readSort` from BOOKING_SORT_COLUMNS. */
  async list(filters: BookingListFilters, page: PageRequest, sort: string): Promise<BookingDetail[]> {
    const { whereSql, params } = bookingListWhere(filters)
    const rows = await query<BookingDetailRow>(`${BOOKING_SELECT} ${whereSql} ORDER BY ${sort} LIMIT ? OFFSET ?`, [
      ...params,
      page.limit,
      page.offset,
    ])
    return rows.map(toBookingDetail)
  },


  /** Locks a booking row until the current transaction ends. */
  async lockById(id: number): Promise<Booking | null> {
    const row = await queryOne<BookingRow>('SELECT * FROM bookings WHERE id = ? FOR UPDATE', [id])
    return row ? toBooking(row) : null
  },

  /** Bookings whose payment deadline has passed (optionally only one booking). */
  async findOverdueIds(bookingId: number | null): Promise<number[]> {
    let sql = "SELECT id FROM bookings WHERE status = 'awaiting_payment' AND payment_due_at < NOW()"
    const params: SqlValue[] = []
    if (bookingId) {
      sql += ' AND id = ?'
      params.push(bookingId)
    }
    const rows = await query<{ id: number }>(sql, params)
    return rows.map((row) => row.id)
  },

  async hasActiveRequest(seekerId: number, kosId: number): Promise<boolean> {
    const id = await queryValue(
      "SELECT id FROM bookings WHERE seeker_id = ? AND kos_id = ? AND status IN ('pending','awaiting_payment')",
      [seekerId, kosId],
    )
    return id !== null
  },

  async create(booking: NewBooking): Promise<number> {
    const result = await execute(
      `INSERT INTO bookings (code, seeker_id, kos_id, room_type_id, start_date, months, end_date,
         price_monthly, subtotal, fee_percent, platform_fee, total, note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        booking.code,
        booking.seekerId,
        booking.kosId,
        booking.roomTypeId,
        booking.startDate,
        booking.months,
        booking.endDate,
        booking.priceMonthly,
        booking.subtotal,
        booking.feePercent,
        booking.platformFee,
        booking.total,
        booking.note,
      ],
    )
    return result.insertId
  },

  async approve(id: number, paymentWindowHours: number): Promise<void> {
    await execute(
      `UPDATE bookings
       SET status = 'awaiting_payment', approved_at = NOW(), payment_due_at = NOW() + INTERVAL ? HOUR
       WHERE id = ?`,
      [paymentWindowHours, id],
    )
  },

  /** Returns the number of changed rows (0 when the booking was not pending). */
  async reject(id: number, reason: string): Promise<number> {
    const result = await execute("UPDATE bookings SET status = 'rejected', reject_reason = ? WHERE id = ? AND status = 'pending'", [
      reason,
      id,
    ])
    return result.affectedRows
  },

  /** Returns the number of changed rows (0 when the booking could no longer be cancelled). */
  async cancel(id: number): Promise<number> {
    const result = await execute("UPDATE bookings SET status = 'cancelled' WHERE id = ? AND status IN ('pending','awaiting_payment')", [id])
    return result.affectedRows
  },

  async expire(id: number): Promise<void> {
    await execute("UPDATE bookings SET status = 'expired' WHERE id = ? AND status = 'awaiting_payment'", [id])
  },

  async markPaid(id: number): Promise<void> {
    await execute("UPDATE bookings SET status = 'paid', paid_at = NOW() WHERE id = ?", [id])
  },

  countPaid(): Promise<number> {
    return queryNumber("SELECT COUNT(*) FROM bookings WHERE status = 'paid'")
  },

  sumPaidTotal(): Promise<number> {
    return queryNumber("SELECT COALESCE(SUM(total), 0) FROM bookings WHERE status = 'paid'")
  },

  sumPaidPlatformFee(): Promise<number> {
    return queryNumber("SELECT COALESCE(SUM(platform_fee), 0) FROM bookings WHERE status = 'paid'")
  },

  /** Rent the owner has earned from paid bookings (the platform fee is paid on top by the seeker). */
  sumOwnerEarnings(ownerId: number): Promise<number> {
    return queryNumber(
      "SELECT COALESCE(SUM(b.subtotal), 0) FROM bookings b JOIN kos k ON k.id = b.kos_id WHERE k.owner_id = ? AND b.status = 'paid'",
      [ownerId],
    )
  },

  /** Units the owner currently has rented out (paid and running today). */
  countOwnerOccupiedUnits(ownerId: number): Promise<number> {
    return queryNumber(
      `SELECT COUNT(*) FROM bookings b JOIN kos k ON k.id = b.kos_id
       WHERE k.owner_id = ? AND b.status = 'paid' AND b.start_date <= CURDATE() AND b.end_date > CURDATE()`,
      [ownerId],
    )
  },

  countOwnerPending(ownerId: number): Promise<number> {
    return queryNumber("SELECT COUNT(*) FROM bookings b JOIN kos k ON k.id = b.kos_id WHERE k.owner_id = ? AND b.status = 'pending'", [
      ownerId,
    ])
  },
}
