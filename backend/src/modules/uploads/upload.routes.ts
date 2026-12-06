import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as uploadController from './upload.controller.ts'

/** Mounted at /api/uploads */
export const uploadRoutes = new Hono<AppEnv>()
uploadRoutes.post('/presign', requireRole(), ...uploadController.presign)
