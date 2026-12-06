import type { BookingDetail } from './booking.types.ts'

export type FormattedBooking = Omit<BookingDetail, 'feePercent' | 'reviewId'> & {
  feePercent: number
  hasReview: boolean
}

export function formatBooking(row: BookingDetail): FormattedBooking {
  const { reviewId, ...booking } = row
  return {
    ...booking,
    feePercent: Number(row.feePercent),
    hasReview: reviewId !== null,
  }
}
