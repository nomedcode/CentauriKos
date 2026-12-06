import { execute, query, queryOne, queryValue } from '#/db/query.ts'

export interface Review {
  id: number
  rating: number
  comment: string | null
  created_at: string
}

export interface KosReview extends Review {
  seeker_name: string
  seeker_avatar: string | null
  room_name: string
}

export interface NewReview {
  bookingId: number
  kosId: number
  seekerId: number
  rating: number
  comment: string | null
}

export const reviewRepository = {
  findForKos(kosId: number): Promise<KosReview[]> {
    return query<KosReview>(
      `SELECT rv.id, rv.rating, rv.comment, rv.created_at, u.name AS seeker_name, u.avatar AS seeker_avatar, r.name AS room_name
       FROM reviews rv
       JOIN users u ON u.id = rv.seeker_id
       JOIN bookings b ON b.id = rv.booking_id
       JOIN room_types r ON r.id = b.room_type_id
       WHERE rv.kos_id = ?
       ORDER BY rv.created_at DESC`,
      [kosId],
    )
  },

  findForBooking(bookingId: number): Promise<Review | null> {
    return queryOne<Review>('SELECT id, rating, comment, created_at FROM reviews WHERE booking_id = ?', [bookingId])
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
