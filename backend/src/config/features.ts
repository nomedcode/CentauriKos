import { env } from './env.ts'

/** Demo mode: fake QRIS payments and demo seed data. */
export function isDemoMode(): boolean {
  return env.DEMO_MODE
}

/** True when every DOKU credential needed for real QRIS payments is set. */
export function isDokuConfigured(): boolean {
  return Boolean(
    env.DOKU_CLIENT_ID &&
      env.DOKU_SECRET_KEY &&
      env.DOKU_PRIVATE_KEY &&
      env.DOKU_MERCHANT_ID &&
      env.DOKU_TERMINAL_ID &&
      env.DOKU_POSTAL_CODE,
  )
}
