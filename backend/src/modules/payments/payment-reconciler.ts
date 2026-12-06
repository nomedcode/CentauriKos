import { isDokuConfigured } from '#/config/features.ts'
import { transaction } from '#/db/query.ts'
import { parseSqlDateTime } from '#/helpers/date.ts'
import { bookingRepository } from '#/modules/bookings/booking.repository.ts'
import { queryQr } from './doku.client.ts'
import { paymentRepository } from './payment.repository.ts'
import { isDemoPayment } from './payment.types.ts'
import type { Payment } from './payment.types.ts'

/** A pending payment is given up 5 minutes after its QR code expires. */
const EXPIRY_GRACE_MS = 5 * 60 * 1000

/**
 * Marks a payment as paid and its booking as paid. Safe to call more than once.
 * The booking becomes paid even if it expired or was cancelled meanwhile, because the money was received.
 */
export async function applyPayment(paymentId: number, payerName: string | null, issuerName: string | null): Promise<void> {
  await transaction(async () => {
    const payment = await paymentRepository.lockById(paymentId)
    if (!payment || payment.status === 'paid') {
      return
    }
    await paymentRepository.markPaid(paymentId, payerName, issuerName)

    const booking = await bookingRepository.lockById(payment.booking_id)
    if (booking && ['awaiting_payment', 'expired', 'cancelled'].includes(booking.status)) {
      await bookingRepository.markPaid(booking.id)
    }
  })
}

/**
 * Asks DOKU for the latest status of a pending payment and stores the result.
 * Returns the payment as it is now in the database.
 */
export async function reconcilePayment(payment: Payment): Promise<Payment> {
  if (payment.status !== 'pending' || isDemoPayment(payment)) {
    return payment
  }

  if (isDokuConfigured() && payment.reference_no) {
    const result = await queryQr(payment.reference_no, payment.partner_reference_no)
    if (result.status === 'paid') {
      if (result.amount !== payment.amount) {
        throw new Error('Nominal pembayaran tidak sesuai')
      }
      await applyPayment(payment.id, result.payerName, result.issuerName)
    } else if (result.status === 'failed') {
      await paymentRepository.markFailed(payment.id)
    }
  }

  const fresh = (await paymentRepository.findById(payment.id))!
  const isLongExpired = parseSqlDateTime(fresh.expires_at).getTime() < Date.now() - EXPIRY_GRACE_MS
  if (fresh.status === 'pending' && isLongExpired) {
    await paymentRepository.markExpired(fresh.id)
    return { ...fresh, status: 'expired' }
  }
  return fresh
}

/** Reconciles a list of payments, logging (not throwing) individual failures. */
export async function reconcilePaymentsQuietly(payments: Payment[], context: string): Promise<void> {
  for (const payment of payments) {
    try {
      await reconcilePayment(payment)
    } catch (error) {
      console.error(`${context}: ${(error as Error).message}`)
    }
  }
}
