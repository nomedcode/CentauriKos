import { factory } from '#/helpers/factory.ts'
import { validateJson } from '#/helpers/validation.ts'
import { saveSettingsSchema } from './settings.schemas.ts'
import { settingsService } from './settings.service.ts'

export const getConfig = factory.createHandlers(async (c) => {
  return c.json(await settingsService.getPublicConfig())
})

export const saveSettings = factory.createHandlers(validateJson(saveSettingsSchema), async (c) => {
  const input = c.req.valid('json')
  const saved = await settingsService.saveSettings({
    platformFeePercent: input.platform_fee_percent,
    paymentWindowHours: input.payment_window_hours,
    minWithdrawal: input.min_withdrawal,
  })
  return c.json(saved)
})
