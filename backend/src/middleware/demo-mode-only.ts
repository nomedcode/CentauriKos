import { createMiddleware } from 'hono/factory'
import { isDemoMode } from '#/config/features.ts'
import { fail } from '#/helpers/http-error.ts'

/** Hides an endpoint (404) unless DEMO_MODE is on. */
export const demoModeOnly = createMiddleware(async (_c, next) => {
  if (!isDemoMode()) {
    fail('Mode demo tidak aktif', 404)
  }
  await next()
})
