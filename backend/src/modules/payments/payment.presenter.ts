import type { Payment } from './payment.types.ts'

export function formatPayment(payment: Payment | null) {
  if (!payment) {
    return null
  }
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    partnerReferenceNo: payment.partnerReferenceNo,
    // The QR code is only useful (and only shown) while the payment is pending.
    qrContent: payment.status === 'pending' ? payment.qrContent : null,
    amount: payment.amount,
    status: payment.status,
    expiresAt: payment.expiresAt,
    paidAt: payment.paidAt,
    payerName: payment.payerName,
    issuerName: payment.issuerName,
  }
}
