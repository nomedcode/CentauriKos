import { createMiddleware } from 'hono/factory'

/** Adds headers that every API response should carry. */
export const securityHeaders = createMiddleware(async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Cache-Control', 'no-store')
})
