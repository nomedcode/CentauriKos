export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired'

/** A QRIS payment attempt for a booking (a row of the `payments` table). */
export interface Payment {
  id: number
  bookingId: number
  partnerReferenceNo: string
  referenceNo: string | null
  qrContent: string | null
  amount: number
  status: PaymentStatus
  expiresAt: Date
  paidAt: Date | null
  payerName: string | null
  issuerName: string | null
  createdAt: Date
}

export interface NewPayment {
  bookingId: number
  partnerReferenceNo: string
  referenceNo: string
  qrContent: string
  amount: number
  expiresAt: Date
}

/** Demo payments use references starting with this prefix. */
export const DEMO_REFERENCE_PREFIX = 'DEMO-'

export function isDemoPayment(payment: Pick<Payment, 'referenceNo'>): boolean {
  return (payment.referenceNo ?? '').startsWith(DEMO_REFERENCE_PREFIX)
}
