import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as userController from './user.controller.ts'

/** Mounted at /api/admin/users */
export const adminUserRoutes = new Hono<AppEnv>()
adminUserRoutes.use(requireRole('admin'))
adminUserRoutes.get('/list', ...userController.listForAdmin)
adminUserRoutes.post('/toggle', ...userController.toggleActive)
