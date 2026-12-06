import { z } from 'zod'
import { requiredInt } from '#/helpers/validation.ts'

const PLATFORM_FEE_MESSAGE = 'Platform fee harus 0 sampai 50 persen'

const platformFeePercent = z
  .number({ error: PLATFORM_FEE_MESSAGE })
  .min(0, PLATFORM_FEE_MESSAGE)
  .max(50, PLATFORM_FEE_MESSAGE)

export const saveSettingsSchema = z.object({
  platformFeePercent,
  paymentWindowHours: requiredInt('Batas waktu pembayaran', { min: 1, max: 168 }),
  minWithdrawal: requiredInt('Minimal penarikan', { min: 10_000, max: 100_000_000 }),
})
