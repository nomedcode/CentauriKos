import { Hono } from 'hono'
import { authenticate } from '#/middleware/auth.ts'
import { handleError, handleNotFound } from '#/middleware/error-handler.ts'
import { securityHeaders } from '#/middleware/security-headers.ts'
import type { AppEnv } from '#/types/app-env.ts'
import { apiRoutes } from './routes.ts'

/** Builds the Hono app used by both the local server and the Lambda handler. */
export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>()

  app.use('/api/*', securityHeaders)
  app.use('/api/*', authenticate)
  app.route('/api', apiRoutes)

  app.onError(handleError)
  app.notFound(handleNotFound)

  return app
}
