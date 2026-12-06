import { isDemoMode, isDokuConfigured } from '#/config/features.ts'
import { settingsRepository } from './settings.repository.ts'

/** Each setting's key in the `settings` table and the value used when it has no row. */
const SETTING_COLUMNS = {
  platformFeePercent: { key: 'platform_fee_percent', defaultValue: '2.5' },
  paymentWindowHours: { key: 'payment_window_hours', defaultValue: '24' },
  minWithdrawal: { key: 'min_withdrawal', defaultValue: '50000' },
}

export type SettingName = keyof typeof SETTING_COLUMNS

export interface Settings {
  platformFeePercent: number
  paymentWindowHours: number
  minWithdrawal: number
}

export interface SettingsInput {
  platformFeePercent: number
  paymentWindowHours: number
  minWithdrawal: number
}

/**
 * Settings are read from the database on every call (no long-lived cache),
 * so a change by an admin applies immediately on every Lambda instance.
 */
async function getSettings(): Promise<Settings> {
  const stored = await settingsRepository.findAll()
  const read = (name: SettingName): string => stored[SETTING_COLUMNS[name].key] ?? SETTING_COLUMNS[name].defaultValue

  return {
    platformFeePercent: Number(read('platformFeePercent')),
    paymentWindowHours: Number.parseInt(read('paymentWindowHours'), 10),
    minWithdrawal: Number.parseInt(read('minWithdrawal'), 10),
  }
}

/** Public configuration for the frontend (`GET /api/config`). */
async function getPublicConfig() {
  return {
    ...(await getSettings()),
    paymentsEnabled: isDokuConfigured() || isDemoMode(),
    demoMode: isDemoMode(),
  }
}

async function saveSettings(input: SettingsInput): Promise<Record<SettingName, string>> {
  const values: Record<SettingName, string> = {
    platformFeePercent: String(Math.round(input.platformFeePercent * 100) / 100),
    paymentWindowHours: String(input.paymentWindowHours),
    minWithdrawal: String(input.minWithdrawal),
  }
  for (const name of Object.keys(values) as SettingName[]) {
    await settingsRepository.save(SETTING_COLUMNS[name].key, values[name])
  }
  return values
}

export const settingsService = {
  getSettings,
  getPublicConfig,
  saveSettings,
}
