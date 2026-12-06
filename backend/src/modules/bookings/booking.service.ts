import { transaction } from '#/db/query.ts'
import { addDays, addMonths, compactDate, isValidDate, todayUtc } from '#/helpers/date.ts'
import { fail } from '#/helpers/http-error.ts'
import { toPage } from '#/helpers/pagination.ts'
import type { Paged, PageRequest } from '#/helpers/pagination.ts'
import type { ColumnFilterClause } from '#/helpers/column-filters.ts'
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
import type { BookingDetail } from './booking.types.ts'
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
  columns: ColumnFilterClause
}

/**
 * Loads a booking the user is allowed to see: the seeker who made it,
 * the owner of the kos, or an admin. Everyone else gets 404.
 */
async function findForUser(bookingId: number, user: User): Promise<BookingDetail> {
  const booking = await bookingRepository.findDetailedById(bookingId)
  const isAllowed =
    booking !== null &&
    (user.role === 'admin' ||
      (user.role === 'seeker' && booking.seekerId === user.id) ||
      (user.role === 'owner' && booking.ownerId === user.id))
  if (!booking || !isAllowed) {
    fail('Booking tidak ditemukan', 404)
  }
  return booking
}

async function findFormattedForUser(bookingId: number, user: User): Promise<FormattedBooking> {
  return formatBooking(await findForUser(bookingId, user))
}

/** Bookings visible to the user: their own (seeker), their kos' (owner), or all (admin). */
async function list(user: User, input: ListBookingsInput, page: PageRequest, sort: string): Promise<Paged<FormattedBooking>> {
  await expireOverdueBookings()
  const filters = {
    seekerId: user.role === 'seeker' ? user.id : null,
    ownerId: user.role === 'owner' ? user.id : null,
    ...input,
  }
  const total = await bookingRepository.count(filters)
  const rows = await bookingRepository.list(filters, page, sort)
  return toPage(rows.map(formatBooking), total, page)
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

  const { platformFeePercent: feePercent } = await settingsService.getSettings()
  return {
    ...calculateQuote(room.priceMonthly, months, feePercent),
    startDate,
    endDate: addMonths(startDate, months),
  }
}

/** A unique-enough booking code, e.g. "KS260131A1B2C3D4". */
function generateBookingCode(): string {
  return 'KS' + compactDate() + randomHex(4).toUpperCase()
}

async function create(seeker: User, input: CreateBookingInput): Promise<FormattedBooking> {
  if (!isValidDate(input.startDate)) {
    fail('Tanggal mulai tidak valid', 422)
  }
  // The start date is the visitor's local calendar date. Their "today" can be one day
  // behind UTC (time zones down to UTC-12), so yesterday in UTC is still accepted.
  const today = todayUtc()
  if (input.startDate < addDays(today, -1) || input.startDate > addDays(today, MAX_START_DAYS_AHEAD)) {
    fail(`Tanggal mulai harus antara hari ini dan ${MAX_START_DAYS_AHEAD} hari ke depan`, 422)
  }

  const room = await roomRepository.findBookable(input.roomTypeId)
  if (!room) {
    fail('Tipe kamar tidak ditemukan', 404)
  }
  if ((await roomService.availableUnits(room)) < 1) {
    fail('Kamar tipe ini sedang penuh', 409)
  }
  if (await bookingRepository.hasActiveRequest(seeker.id, room.kosId)) {
    fail('Anda masih memiliki pengajuan aktif di kos ini', 409)
  }

  const { platformFeePercent: feePercent } = await settingsService.getSettings()
  const quote = calculateQuote(room.priceMonthly, input.months, feePercent)
  const bookingId = await bookingRepository.create({
    code: generateBookingCode(),
    seekerId: seeker.id,
    kosId: room.kosId,
    roomTypeId: room.id,
    startDate: input.startDate,
    months: input.months,
    endDate: addMonths(input.startDate, input.months),
    priceMonthly: quote.priceMonthly,
    subtotal: quote.subtotal,
    feePercent: quote.feePercent,
    platformFee: quote.platformFee,
    total: quote.total,
    note: input.note,
  })

  return findFormattedForUser(bookingId, seeker)
}

/** Owner approves a pending booking; the seeker then has `paymentWindowHours` to pay. */
async function approve(owner: User, bookingId: number): Promise<FormattedBooking> {
  await findForUser(bookingId, owner)

  await transaction(async () => {
    const booking = await bookingRepository.lockById(bookingId)
    if (booking?.status !== 'pending') {
      fail('Booking ini tidak menunggu persetujuan', 409)
    }
    const room = await roomRepository.lockById(booking.roomTypeId)
    if (!room || (await roomService.availableUnits(room)) < 1) {
      fail('Tidak ada kamar tersisa untuk tipe ini', 409)
    }
    const { paymentWindowHours: hours } = await settingsService.getSettings()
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
