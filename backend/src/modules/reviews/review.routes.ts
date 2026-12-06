import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as reviewController from './review.controller.ts'

/** Mounted at /api/reviews */
export const reviewRoutes = new Hono<AppEnv>()
reviewRoutes.post('/create', requireRole('seeker'), ...reviewController.create)
