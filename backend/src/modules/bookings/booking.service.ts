import { transaction } from '#/db/query.ts'
import { addDays, addMonths, compactDateInJakarta, isValidDate, todayInJakarta } from '#/helpers/date.ts'
import { fail } from '#/helpers/http-error.ts'
import { randomHex } from '#/helpers/random.ts'
import { formatPayment } from '#/modules/payments/payment.presenter.ts'
import { paymentRepository } from '#/modules/payments/payment.repository.ts'
import { reconcilePaymentsQuietly } from '#/modules/payments/payment-reconciler.ts'
import { reviewRepository } from '#/modules/reviews/review.repository.ts'
import { roomRepository } from '#/modules/rooms/room.repository.ts'
import { roomService } from '#/modules/rooms/room.service.ts'
import { settingsService } from '#/modules/settings/settings.service.ts'
import type { User } from '#/modules/users/user.types.ts'
import { expireOverdueBookings } from './booking-expiry.ts'
import type { BookingStatus } from './booking.constants.ts'
import { formatBooking } from './booking.presenter.ts'
import type { FormattedBooking } from './booking.presenter.ts'
import { bookingRepository } from './booking.repository.ts'
import type { BookingDetailRow } from './booking.types.ts'
import { calculateQuote } from './pricing.ts'

const MAX_START_DAYS_AHEAD = 90

export interface CreateBookingInput {
  roomTypeId: number
  months: number
  startDate: string
  note: string | null
}

export interface ListBookingsInput {
  status: BookingStatus | null
  kosId: number | null
  search: string
}

/**
 * Loads a booking the user is allowed to see: the seeker who made it,
 * the owner of the kos, or an admin. Everyone else gets 404.
 */
async function findForUser(bookingId: number, user: User): Promise<BookingDetailRow> {
  const booking = await bookingRepository.findDetailedById(bookingId)
  const isAllowed =
    booking !== null &&
    (user.role === 'admin' ||
      (user.role === 'seeker' && booking.seeker_id === user.id) ||
      (user.role === 'owner' && booking.owner_id === user.id))
  if (!booking || !isAllowed) {
    fail('Booking tidak ditemukan', 404)
  }
  return booking
}

async function findFormattedForUser(bookingId: number, user: User): Promise<FormattedBooking> {
  return formatBooking(await findForUser(bookingId, user))
}

/** Bookings visible to the user: their own (seeker), their kos' (owner), or all (admin). */
async function list(user: User, input: ListBookingsInput): Promise<FormattedBooking[]> {
  await expireOverdueBookings()
  const rows = await bookingRepository.list({
    seekerId: user.role === 'seeker' ? user.id : null,
    ownerId: user.role === 'owner' ? user.id : null,
    ...input,
  })
  return rows.map(formatBooking)
}

async function getDetail(bookingId: number, user: User) {
  await findForUser(bookingId, user)
  await expireOverdueBookings(bookingId)

  return {
    ...(await findFormattedForUser(bookingId, user)),
    payment: formatPayment(await paymentRepository.findLatestForBooking(bookingId)),
    review: await reviewRepository.findForBooking(bookingId),
  }
}

async function getQuote(roomTypeId: number, months: number, startDate: string) {
  const room = await roomRepository.findQuotable(roomTypeId)
  if (!room) {
    fail('Tipe kamar tidak ditemukan', 404)
  }
  if (!isValidDate(startDate)) {
    fail('Tanggal mulai tidak valid', 422)
  }

  const { platform_fee_percent: feePercent } = await settingsService.getSettings()
  return {
    ...calculateQuote(room.price_monthly, months, feePercent),
    start_date: startDate,
    end_date: addMonths(startDate, months),
  }
}

/** A unique-enough booking code, e.g. "KS260131A1B2C3D4". */
function generateBookingCode(): string {
  return 'KS' + compactDateInJakarta() + randomHex(4).toUpperCase()
}

async function create(seeker: User, input: CreateBookingInput): Promise<FormattedBooking> {
  const today = todayInJakarta()
  if (!isValidDate(input.startDate)) {
    fail('Tanggal mulai tidak valid', 422)
  }
  if (input.startDate < today || input.startDate > addDays(today, MAX_START_DAYS_AHEAD)) {
    fail(`Tanggal mulai harus antara hari ini dan ${MAX_START_DAYS_AHEAD} hari ke depan`, 422)
  }

  const room = await roomRepository.findBookable(input.roomTypeId)
  if (!room) {
    fail('Tipe kamar tidak ditemukan', 404)
  }
  if ((await roomService.availableUnits(room)) < 1) {
    fail('Kamar tipe ini sedang penuh', 409)
  }
  if (await bookingRepository.hasActiveRequest(seeker.id, room.kos_id)) {
    fail('Anda masih memiliki pengajuan aktif di kos ini', 409)
  }

  const { platform_fee_percent: feePercent } = await settingsService.getSettings()
  const quote = calculateQuote(room.price_monthly, input.months, feePercent)
  const bookingId = await bookingRepository.create({
    code: generateBookingCode(),
    seekerId: seeker.id,
    kosId: room.kos_id,
    roomTypeId: room.id,
    startDate: input.startDate,
    months: input.months,
    endDate: addMonths(input.startDate, input.months),
    priceMonthly: quote.price_monthly,
    subtotal: quote.subtotal,
    feePercent: quote.fee_percent,
    platformFee: quote.platform_fee,
    total: quote.total,
    note: input.note,
  })

  return findFormattedForUser(bookingId, seeker)
}

/** Owner approves a pending booking; the seeker then has `payment_window_hours` to pay. */
async function approve(owner: User, bookingId: number): Promise<FormattedBooking> {
  await findForUser(bookingId, owner)

  await transaction(async () => {
    const booking = await bookingRepository.lockById(bookingId)
    if (booking?.status !== 'pending') {
      fail('Booking ini tidak menunggu persetujuan', 409)
    }
    const room = await roomRepository.lockById(booking.room_type_id)
    if (!room || (await roomService.availableUnits(room)) < 1) {
      fail('Tidak ada kamar tersisa untuk tipe ini', 409)
    }
    const { payment_window_hours: hours } = await settingsService.getSettings()
    await bookingRepository.approve(bookingId, Math.max(1, hours))
  })

  return findFormattedForUser(bookingId, owner)
}

async function reject(owner: User, bookingId: number, reason: string): Promise<FormattedBooking> {
  await findForUser(bookingId, owner)
  if ((await bookingRepository.reject(bookingId, reason)) === 0) {
    fail('Booking ini tidak menunggu persetujuan', 409)
  }
  return findFormattedForUser(bookingId, owner)
}

async function cancel(seeker: User, bookingId: number): Promise<FormattedBooking> {
  const booking = await findForUser(bookingId, seeker)
  if (booking.status !== 'pending' && booking.status !== 'awaiting_payment') {
    fail('Booking ini tidak dapat dibatalkan', 409)
  }

  // A QR payment may have gone through just now; check before cancelling.
  await reconcilePaymentsQuietly(await paymentRepository.findPendingForBooking(bookingId), 'cancel reconcile')

  if ((await bookingRepository.cancel(bookingId)) === 0) {
    fail('Booking sudah dibayar atau berubah status', 409)
  }
  await paymentRepository.expirePendingForBooking(bookingId)
  return findFormattedForUser(bookingId, seeker)
}

export const bookingService = {
  findForUser,
  list,
  getDetail,
  getQuote,
  create,
  approve,
  reject,
  cancel,
}
