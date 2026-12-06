import { createFactory } from 'hono/factory'
import type { AppEnv } from '#/types/app-env.ts'

/**
 * Shared Hono factory. Controllers use `factory.createHandlers(...)` so that
 * validated input (`c.req.valid('json')`) and `c.get('user')` stay typed.
 */
export const factory = createFactory<AppEnv>()
