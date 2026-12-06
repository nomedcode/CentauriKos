import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { fail } from '#/helpers/http-error.ts'
import type { Role, User } from '#/modules/users/user.types.ts'
import type { AppEnv } from '#/types/app-env.ts'

/** Ensures there is a signed-in user (401) and, if roles are given, that they have one of them (403). */
export function assertRole(user: User | null, roles: Role[]): User {
  if (!user) {
    fail('Silakan masuk terlebih dahulu', 401)
  }
  if (roles.length > 0 && !roles.includes(user.role)) {
    fail('Anda tidak memiliki akses', 403)
  }
  return user
}

/**
 * Route middleware: only lets signed-in users through.
 * `requireRole()` allows any role, `requireRole('owner', 'admin')` allows only those roles.
 */
export function requireRole(...roles: Role[]) {
  return createMiddleware<AppEnv>(async (c, next) => {
    assertRole(c.get('user'), roles)
    await next()
  })
}

/** Returns the signed-in user in a handler that sits behind requireRole(). */
export function currentUser(c: Context<AppEnv>): User {
  return assertRole(c.get('user'), [])
}
