import { isDemoMode, isDokuConfigured } from '#/config/features.ts'
import { transaction } from '#/db/query.ts'
import { parseSqlDateTime, toSqlDateTime } from '#/helpers/date.ts'
import { fail } from '#/helpers/http-error.ts'
import { expireOverdueBookings } from '#/modules/bookings/booking-expiry.ts'
import { bookingRepository } from '#/modules/bookings/booking.repository.ts'
import { bookingService } from '#/modules/bookings/booking.service.ts'
import type { User } from '#/modules/users/user.types.ts'
import { generateQr, QR_VALIDITY_SECONDS } from './doku.client.ts'
import type { GeneratedQr } from './doku.client.ts'
import { formatPayment } from './payment.presenter.ts'
import { applyPayment, reconcilePayment, reconcilePaymentsQuietly } from './payment-reconciler.ts'
import { paymentRepository } from './payment.repository.ts'
import { DEMO_REFERENCE_PREFIX, isDemoPayment } from './payment.types.ts'
import type { Payment } from './payment.types.ts'

/** A QR code must stay valid for at least this long to be worth showing. */
const MIN_QR_LIFETIME_MS = 60 * 1000

export type NotificationResult =
  | { status: 200; responseCode: '2005200'; responseMessage: string }
  | { status: 404; responseCode: '4045200'; responseMessage: string }
  | { status: 500; responseCode: '5005200'; responseMessage: string }
  | { status: 503; responseCode: '5035200'; responseMessage: string }

async function createQr(partnerReferenceNo: string, amount: number, expiresAt: Date): Promise<GeneratedQr> {
  if (!isDokuConfigured()) {
    return {
      referenceNo: DEMO_REFERENCE_PREFIX + partnerReferenceNo,
      qrContent: `DEMO-QRIS|${partnerReferenceNo}|${amount}`,
    }
  }
  try {
    return await generateQr(partnerReferenceNo, amount, expiresAt)
  } catch (error) {
    console.error(error)
    fail('Gagal membuat QRIS, silakan coba lagi', 502)
  }
}

/**
 * Returns a QRIS payment for a booking that awaits payment.
 * A still-valid pending QR is reused; otherwise a new one is generated.
 */
async function create(seeker: User, bookingId: number) {
  await bookingService.findForUser(bookingId, seeker)
  if (!isDokuConfigured() && !isDemoMode()) {
    fail('Pembayaran QRIS belum dikonfigurasi', 503)
  }

  await reconcilePaymentsQuietly(await paymentRepository.findExpiredPendingForBooking(bookingId), 'reconcile old payment')
  await expireOverdueBookings(bookingId)

  const payment = await transaction(async (): Promise<Payment> => {
    const booking = (await bookingRepository.lockById(bookingId))!
    if (booking.status === 'paid') {
      fail('Booking ini sudah dibayar', 409)
    }
    if (booking.status !== 'awaiting_payment') {
      fail('Booking ini belum dapat dibayar', 409)
    }

    const existing = await paymentRepository.findUsablePendingForBooking(bookingId)
    if (existing) {
      return existing
    }

    const paymentDue = parseSqlDateTime(booking.payment_due_at!)
    const qrExpiry = new Date(Math.min(Date.now() + QR_VALIDITY_SECONDS * 1000, paymentDue.getTime()))
    if (qrExpiry.getTime() - Date.now() < MIN_QR_LIFETIME_MS) {
      fail('Batas waktu pembayaran sudah habis', 409)
    }

    const attempt = (await paymentRepository.countForBooking(bookingId)) + 1
    const partnerReferenceNo = `${booking.code}-${attempt}`
    const qr = await createQr(partnerReferenceNo, booking.total, qrExpiry)

    const paymentId = await paymentRepository.create({
      bookingId,
      partnerReferenceNo,
      referenceNo: qr.referenceNo,
      qrContent: qr.qrContent,
      amount: booking.total,
      expiresAt: toSqlDateTime(qrExpiry),
    })
    return (await paymentRepository.findById(paymentId))!
  })

  return { ...formatPayment(payment), demo: isDemoPayment(payment) }
}

/** Re-checks the latest payment of a booking (used by the payment dialog while polling). */
async function reconcile(user: User, bookingId: number) {
  await bookingService.findForUser(bookingId, user)

  const latest = await paymentRepository.findLatestForBooking(bookingId)
  if (latest?.status === 'pending') {
    await reconcilePaymentsQuietly([latest], 'reconcile')
  }
  await expireOverdueBookings(bookingId)

  const booking = await bookingService.findForUser(bookingId, user)
  return {
    booking_status: booking.status,
    payment: formatPayment(await paymentRepository.findLatestForBooking(bookingId)),
  }
}

/** Demo mode only: marks the pending demo payment as paid. */
async function payDemo(seeker: User, bookingId: number) {
  await bookingService.findForUser(bookingId, seeker)

  const payment = await paymentRepository.findLatestDemoPendingForBooking(bookingId)
  if (!payment) {
    fail('Tidak ada pembayaran demo yang menunggu', 409)
  }
  await applyPayment(payment.id, seeker.name, 'DEMO QRIS')
  return formatPayment(await paymentRepository.findById(payment.id))
}

/** Extracts every reference DOKU might send in a notification (SNAP and legacy formats). */
function collectReferences(body: Record<string, any>, query: Record<string, string>): string[] {
  const candidates = [
    body.originalPartnerReferenceNo,
    body.partnerReferenceNo,
    body.originalReferenceNo,
    body.referenceNo,
    body.order?.invoice_number,
    body.INVOICE,
    body.REFERENCEID,
    query.INVOICE,
    query.REFERENCEID,
  ]
  const references = candidates.map((value) => (value === undefined || value === null ? '' : String(value))).filter((value) => value !== '')
  return [...new Set(references)]
}

/**
 * Handles DOKU's payment notification. The notification is not trusted on its own:
 * the payment is looked up and its status is confirmed by querying DOKU.
 */
async function handleNotification(body: Record<string, any>, query: Record<string, string>): Promise<NotificationResult> {
  let payment: Payment | null = null
  for (const reference of collectReferences(body, query)) {
    payment = await paymentRepository.findByReference(reference)
    if (payment) {
      break
    }
  }
  if (!payment) {
    return { status: 404, responseCode: '4045200', responseMessage: 'Transaction not found' }
  }

  try {
    payment = await reconcilePayment(payment)
  } catch (error) {
    console.error(`doku notify: ${(error as Error).message}`)
    return { status: 500, responseCode: '5005200', responseMessage: 'Reconcile failed' }
  }

  if (payment.status === 'pending') {
    return { status: 503, responseCode: '5035200', responseMessage: 'Pembayaran masih diproses' }
  }
  return { status: 200, responseCode: '2005200', responseMessage: 'Successful' }
}

export const paymentService = {
  create,
  reconcile,
  payDemo,
  handleNotification,
}
