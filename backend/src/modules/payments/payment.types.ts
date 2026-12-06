export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired'

/** A row of the `payments` table. */
export interface Payment {
  id: number
  booking_id: number
  partner_reference_no: string
  reference_no: string | null
  qr_content: string | null
  amount: number
  status: PaymentStatus
  expires_at: string
  paid_at: string | null
  payer_name: string | null
  issuer_name: string | null
  created_at: string
}

export interface NewPayment {
  bookingId: number
  partnerReferenceNo: string
  referenceNo: string
  qrContent: string
  amount: number
  expiresAt: string
}

/** Demo payments use references starting with this prefix. */
export const DEMO_REFERENCE_PREFIX = 'DEMO-'

export function isDemoPayment(payment: Pick<Payment, 'reference_no'>): boolean {
  return (payment.reference_no ?? '').startsWith(DEMO_REFERENCE_PREFIX)
}
