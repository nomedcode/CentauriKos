export interface Quote {
  price_monthly: number
  months: number
  subtotal: number
  fee_percent: number
  platform_fee: number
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
    price_monthly: priceMonthly,
    months,
    subtotal,
    fee_percent: feePercent,
    platform_fee: platformFee,
    total: subtotal + platformFee,
  }
}
