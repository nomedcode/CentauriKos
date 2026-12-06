import { z } from 'zod'
import { requiredInt } from '#/helpers/validation.ts'

const platformFeePercent = z.unknown().optional().transform((value, context): number => {
  const isNumeric = (typeof value === 'number' && Number.isFinite(value)) || (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value)))
  const number = Number(value)
  if (!isNumeric || number < 0 || number > 50) {
    context.addIssue({ code: 'custom', message: 'Platform fee harus 0 sampai 50 persen' })
    return z.NEVER
  }
  return number
})

export const saveSettingsSchema = z.object({
  platform_fee_percent: platformFeePercent,
  payment_window_hours: requiredInt('Batas waktu pembayaran', { min: 1, max: 168 }),
  min_withdrawal: requiredInt('Minimal penarikan', { min: 10_000, max: 100_000_000 }),
})
