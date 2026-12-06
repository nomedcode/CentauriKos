import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as favoriteController from './favorite.controller.ts'

/** Mounted at /api/favorites */
export const favoriteRoutes = new Hono<AppEnv>()
favoriteRoutes.use(requireRole('seeker'))
favoriteRoutes.get('/list', ...favoriteController.list)
favoriteRoutes.post('/toggle', ...favoriteController.toggle)
