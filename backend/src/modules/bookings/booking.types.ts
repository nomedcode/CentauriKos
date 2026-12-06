import type { ColumnFilterClause } from '#/helpers/column-filters.ts'
import type { BookingStatus } from './booking.constants.ts'

/** A booking request (a row of the `bookings` table). */
export interface Booking {
  id: number
  code: string
  seekerId: number
  kosId: number
  roomTypeId: number
  startDate: string
  months: number
  endDate: string
  priceMonthly: number
  subtotal: number
  feePercent: string
  platformFee: number
  total: number
  status: BookingStatus
  note: string | null
  rejectReason: string | null
  approvedAt: Date | null
  paymentDueAt: Date | null
  paidAt: Date | null
  createdAt: Date
}

/** A booking with kos, room, seeker and owner details (see BOOKING_SELECT). */
export interface BookingDetail extends Booking {
  kosName: string
  kosCity: string
  kosAddress: string
  ownerId: number
  roomName: string
  seekerName: string
  seekerEmail: string
  seekerPhone: string | null
  ownerName: string
  ownerPhone: string | null
  cover: string | null
  reviewId: number | null
}

export interface NewBooking {
  code: string
  seekerId: number
  kosId: number
  roomTypeId: number
  startDate: string
  months: number
  endDate: string
  priceMonthly: number
  subtotal: number
  feePercent: number
  platformFee: number
  total: number
  note: string | null
}

export interface BookingListFilters {
  seekerId: number | null
  ownerId: number | null
  status: BookingStatus | null
  kosId: number | null
  search: string
  /** Per-column filters from `readColumnFilters`. */
  columns: ColumnFilterClause
}
