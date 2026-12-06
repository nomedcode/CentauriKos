import { createMiddleware } from 'hono/factory'
import { verifyToken } from '#/helpers/token.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import type { AppEnv } from '#/types/app-env.ts'

const BEARER_PREFIX = 'Bearer '

/**
 * Reads the `Authorization: Bearer <token>` header and loads the signed-in user.
 * Missing, invalid or expired tokens and deactivated users are treated as guests.
 */
export const authenticate = createMiddleware<AppEnv>(async (c, next) => {
  c.set('user', null)

  const header = c.req.header('Authorization') ?? ''
  if (header.startsWith(BEARER_PREFIX)) {
    const payload = await verifyToken(header.slice(BEARER_PREFIX.length).trim())
    if (payload) {
      c.set('user', await userRepository.findActiveById(payload.sub))
    }
  }

  await next()
})
