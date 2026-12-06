import type { BookingDetailRow } from './booking.types.ts'

export type FormattedBooking = Omit<BookingDetailRow, 'feePercent' | 'reviewId'> & {
  feePercent: number
  hasReview: boolean
}

export function formatBooking(row: BookingDetailRow): FormattedBooking {
  const { reviewId, ...booking } = row
  return {
    ...booking,
    feePercent: Number(row.feePercent),
    hasReview: reviewId !== null,
  }
}
