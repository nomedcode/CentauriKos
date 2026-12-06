import { execute, query, queryOne, queryValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'

export interface Review {
  id: number
  rating: number
  comment: string | null
  createdAt: Date
}

export interface KosReview extends Review {
  seekerName: string
  seekerAvatar: string | null
  roomName: string
}

export interface NewReview {
  bookingId: number
  kosId: number
  seekerId: number
  rating: number
  comment: string | null
}

interface ReviewRow {
  id: number
  rating: number
  comment: string | null
  created_at: Date
}

interface KosReviewRow extends ReviewRow {
  seeker_name: string
  seeker_avatar: string | null
  room_name: string
}

function toReview(row: ReviewRow): Review {
  return {
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  }
}

function toKosReview(row: KosReviewRow): KosReview {
  return {
    ...toReview(row),
    seekerName: row.seeker_name,
    seekerAvatar: row.seeker_avatar,
    roomName: row.room_name,
  }
}

export const reviewRepository = {
  /** Average rating (one decimal, null without reviews) and review count of a kos. */
  async summaryForKos(kosId: number): Promise<{ rating: number | null; count: number }> {
    const row = await queryOne<{ rating: string | null; count: number }>(
      'SELECT ROUND(AVG(rating), 1) AS rating, COUNT(*) AS count FROM reviews WHERE kos_id = ?',
      [kosId],
    )
    return {
      rating: row?.rating === null || row?.rating === undefined ? null : Number(row.rating),
      count: Number(row?.count ?? 0),
    }
  },

  /** One page of a kos's reviews, newest first. */
  async findForKos(kosId: number, page: PageRequest): Promise<KosReview[]> {
    const rows = await query<KosReviewRow>(
      `SELECT rv.id, rv.rating, rv.comment, rv.created_at, u.name AS seeker_name, u.avatar AS seeker_avatar, r.name AS room_name
       FROM reviews rv
       JOIN users u ON u.id = rv.seeker_id
       JOIN bookings b ON b.id = rv.booking_id
       JOIN room_types r ON r.id = b.room_type_id
       WHERE rv.kos_id = ?
       ORDER BY rv.created_at DESC, rv.id DESC
       LIMIT ? OFFSET ?`,
      [kosId, page.limit, page.offset],
    )
    return rows.map(toKosReview)
  },

  async findForBooking(bookingId: number): Promise<Review | null> {
    const row = await queryOne<ReviewRow>('SELECT id, rating, comment, created_at FROM reviews WHERE booking_id = ?', [bookingId])
    return row ? toReview(row) : null
  },

  async existsForBooking(bookingId: number): Promise<boolean> {
    return (await queryValue('SELECT id FROM reviews WHERE booking_id = ?', [bookingId])) !== null
  },

  async create(review: NewReview): Promise<void> {
    await execute('INSERT INTO reviews (booking_id, kos_id, seeker_id, rating, comment) VALUES (?, ?, ?, ?, ?)', [
      review.bookingId,
      review.kosId,
      review.seekerId,
      review.rating,
      review.comment,
    ])
  },
}
