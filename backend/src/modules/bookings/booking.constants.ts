export const BOOKING_STATUSES = ['pending', 'awaiting_payment', 'paid', 'rejected', 'cancelled', 'expired'] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

/** Bookings in these statuses hold a unit until their end date. Ready to paste into SQL `IN ...`. */
export const OCCUPYING_STATUSES_SQL = "('awaiting_payment','paid')"
