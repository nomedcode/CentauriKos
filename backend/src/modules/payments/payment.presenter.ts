import { sqlDateTimeToIso } from '#/helpers/date.ts'
import type { Payment } from './payment.types.ts'

export function formatPayment(payment: Payment | null) {
  if (!payment) {
    return null
  }
  return {
    id: payment.id,
    booking_id: payment.booking_id,
    partner_reference_no: payment.partner_reference_no,
    // The QR code is only useful (and only shown) while the payment is pending.
    qr_content: payment.status === 'pending' ? payment.qr_content : null,
    amount: payment.amount,
    status: payment.status,
    expires_at: sqlDateTimeToIso(payment.expires_at),
    paid_at: payment.paid_at,
    payer_name: payment.payer_name,
    issuer_name: payment.issuer_name,
  }
}
