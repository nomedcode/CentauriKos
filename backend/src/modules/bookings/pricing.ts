export interface Quote {
  priceMonthly: number
  months: number
  subtotal: number
  feePercent: number
  platformFee: number
  total: number
}

/**
 * Price breakdown for a booking. The seeker pays the platform fee on top of the rent,
 * so the owner receives the full subtotal.
 */
export function calculateQuote(priceMonthly: number, months: number, feePercent: number): Quote {
  const subtotal = priceMonthly * months
  const platformFee = Math.round((subtotal * feePercent) / 100)
  return {
    priceMonthly,
    months,
    subtotal,
    feePercent,
    platformFee,
    total: subtotal + platformFee,
  }
}
