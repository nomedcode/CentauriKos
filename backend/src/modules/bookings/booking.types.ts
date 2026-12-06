import type { BookingStatus } from './booking.constants.ts'

/** A row of the `bookings` table. */
export interface Booking {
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
  approved_at: string | null
  payment_due_at: string | null
  paid_at: string | null
  created_at: string
}

/** A booking joined with kos, room, seeker and owner details (see BOOKING_SELECT). */
export interface BookingDetailRow extends Booking {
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
}
