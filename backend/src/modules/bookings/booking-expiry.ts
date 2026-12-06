import { reconcilePaymentsQuietly } from '#/modules/payments/payment-reconciler.ts'
import { paymentRepository } from '#/modules/payments/payment.repository.ts'
import { bookingRepository } from './booking.repository.ts'

/**
 * Expires bookings whose payment deadline has passed. Runs lazily whenever bookings are read.
 * Pending payments are checked with DOKU first, so a payment that did go through still wins.
 */
export async function expireOverdueBookings(bookingId: number | null = null): Promise<void> {
  for (const id of await bookingRepository.findOverdueIds(bookingId)) {
    await reconcilePaymentsQuietly(await paymentRepository.findPendingForBooking(id), 'expire reconcile')

    const stillPaying = await paymentRepository.countRecentPendingForBooking(id)
    if (stillPaying === 0) {
      await bookingRepository.expire(id)
      await paymentRepository.expirePendingForBooking(id)
    }
  }
}
