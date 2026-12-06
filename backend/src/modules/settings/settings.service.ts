import { isDemoMode, isDokuConfigured } from '#/config/features.ts'
import { settingsRepository } from './settings.repository.ts'

/** Defaults used when a key has no row in the `settings` table. */
const SETTING_DEFAULTS = {
  platform_fee_percent: '2.5',
  payment_window_hours: '24',
  min_withdrawal: '50000',
}

export type SettingKey = keyof typeof SETTING_DEFAULTS

export interface Settings {
  platform_fee_percent: number
  payment_window_hours: number
  min_withdrawal: number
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
  const stored = { ...SETTING_DEFAULTS, ...(await settingsRepository.findAll()) }
  return {
    platform_fee_percent: Number(stored.platform_fee_percent),
    payment_window_hours: Number.parseInt(stored.payment_window_hours, 10),
    min_withdrawal: Number.parseInt(stored.min_withdrawal, 10),
  }
}

/** Public configuration for the frontend (`GET /api/config`). */
async function getPublicConfig() {
  return {
    ...(await getSettings()),
    payments_enabled: isDokuConfigured() || isDemoMode(),
    demo_mode: isDemoMode(),
  }
}

async function saveSettings(input: SettingsInput): Promise<Record<SettingKey, string>> {
  const values: Record<SettingKey, string> = {
    platform_fee_percent: String(Math.round(input.platformFeePercent * 100) / 100),
    payment_window_hours: String(input.paymentWindowHours),
    min_withdrawal: String(input.minWithdrawal),
  }
  for (const [key, value] of Object.entries(values)) {
    await settingsRepository.save(key, value)
  }
  return values
}

export const settingsService = {
  getSettings,
  getPublicConfig,
  saveSettings,
}
