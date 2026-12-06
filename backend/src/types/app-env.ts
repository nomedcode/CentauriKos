import type { User } from '#/modules/users/user.types.ts'

/** Hono environment shared by every route: the signed-in user (or null for guests). */
export interface AppEnv {
  Variables: {
    user: User | null
  }
}
