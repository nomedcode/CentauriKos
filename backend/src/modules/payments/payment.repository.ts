import { execute, query, queryNumber, queryOne } from '#/db/query.ts'
import type { NewPayment, Payment } from './payment.types.ts'

export const paymentRepository = {
  findById(id: number): Promise<Payment | null> {
    return queryOne<Payment>('SELECT * FROM payments WHERE id = ?', [id])
  },

  lockById(id: number): Promise<Payment | null> {
    return queryOne<Payment>('SELECT * FROM payments WHERE id = ? FOR UPDATE', [id])
  },

  findLatestForBooking(bookingId: number): Promise<Payment | null> {
    return queryOne<Payment>('SELECT * FROM payments WHERE booking_id = ? ORDER BY id DESC LIMIT 1', [bookingId])
  },

  findPendingForBooking(bookingId: number): Promise<Payment[]> {
    return query<Payment>("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending'", [bookingId])
  },

  /** Pending payments whose QR code has already expired. */
  findExpiredPendingForBooking(bookingId: number): Promise<Payment[]> {
    return query<Payment>("SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at <= NOW()", [bookingId])
  },

  /** The newest pending payment whose QR code can still be paid. */
  findUsablePendingForBooking(bookingId: number): Promise<Payment | null> {
    return queryOne<Payment>(
      "SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at > NOW() ORDER BY id DESC LIMIT 1",
      [bookingId],
    )
  },

  findLatestDemoPendingForBooking(bookingId: number): Promise<Payment | null> {
    return queryOne<Payment>(
      "SELECT * FROM payments WHERE booking_id = ? AND status = 'pending' AND reference_no LIKE 'DEMO-%' ORDER BY id DESC LIMIT 1",
      [bookingId],
    )
  },

  findByReference(reference: string): Promise<Payment | null> {
    return queryOne<Payment>('SELECT * FROM payments WHERE partner_reference_no = ? OR reference_no = ? ORDER BY id DESC LIMIT 1', [
      reference,
      reference,
    ])
  },

  countForBooking(bookingId: number): Promise<number> {
    return queryNumber('SELECT COUNT(*) FROM payments WHERE booking_id = ?', [bookingId])
  },

  /** Pending payments that expired less than 5 minutes ago or are still running (a payer may be mid-payment). */
  countRecentPendingForBooking(bookingId: number): Promise<number> {
    return queryNumber(
      "SELECT COUNT(*) FROM payments WHERE booking_id = ? AND status = 'pending' AND expires_at > NOW() - INTERVAL 5 MINUTE",
      [bookingId],
    )
  },

  async create(payment: NewPayment): Promise<number> {
    const result = await execute(
      'INSERT INTO payments (booking_id, partner_reference_no, reference_no, qr_content, amount, expires_at) VALUES (?, ?, ?, ?, ?, ?)',
      [payment.bookingId, payment.partnerReferenceNo, payment.referenceNo, payment.qrContent, payment.amount, payment.expiresAt],
    )
    return result.insertId
  },

  async markPaid(id: number, payerName: string | null, issuerName: string | null): Promise<void> {
    await execute("UPDATE payments SET status = 'paid', paid_at = NOW(), payer_name = ?, issuer_name = ? WHERE id = ?", [
      payerName,
      issuerName,
      id,
    ])
  },

  async markFailed(id: number): Promise<void> {
    await execute("UPDATE payments SET status = 'failed' WHERE id = ? AND status = 'pending'", [id])
  },

  async markExpired(id: number): Promise<void> {
    await execute("UPDATE payments SET status = 'expired' WHERE id = ? AND status = 'pending'", [id])
  },

  async expirePendingForBooking(bookingId: number): Promise<void> {
    await execute("UPDATE payments SET status = 'expired' WHERE booking_id = ? AND status = 'pending'", [bookingId])
  },
}
