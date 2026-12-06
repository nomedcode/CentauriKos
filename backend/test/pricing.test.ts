import { describe, expect, it } from 'vitest'
import { calculateQuote } from '#/modules/bookings/pricing.ts'
import { formatRupiah } from '#/helpers/money.ts'

describe('calculateQuote', () => {
  it('adds the platform fee on top of the rent', () => {
    expect(calculateQuote(1_500_000, 3, 2.5)).toEqual({
      price_monthly: 1_500_000,
      months: 3,
      subtotal: 4_500_000,
      fee_percent: 2.5,
      platform_fee: 112_500,
      total: 4_612_500,
    })
  })

  it('rounds the fee to whole rupiah', () => {
    expect(calculateQuote(1_234_567, 1, 2.5).platform_fee).toBe(30_864)
  })
})

describe('formatRupiah', () => {
  it('uses dots as thousand separators', () => {
    expect(formatRupiah(50_000)).toBe('Rp50.000')
    expect(formatRupiah(1_500_000)).toBe('Rp1.500.000')
    expect(formatRupiah(999)).toBe('Rp999')
  })
})
