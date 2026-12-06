import type { BookingDetailRow } from './booking.types.ts'

export type FormattedBooking = Omit<BookingDetailRow, 'fee_percent' | 'review_id'> & {
  fee_percent: number
  has_review: boolean
}

export function formatBooking(row: BookingDetailRow): FormattedBooking {
  const { review_id: reviewId, ...booking } = row
  return {
    ...booking,
    fee_percent: Number(row.fee_percent),
    has_review: reviewId !== null,
  }
}
