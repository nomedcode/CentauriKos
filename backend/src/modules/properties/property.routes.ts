import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as propertyController from './property.controller.ts'

/** Mounted at /api/properties */
export const propertyRoutes = new Hono<AppEnv>()
propertyRoutes.get('/search', ...propertyController.search)
propertyRoutes.get('/detail', ...propertyController.detail)
propertyRoutes.get('/cities', ...propertyController.cities)

/** Mounted at /api/owner/properties */
export const ownerPropertyRoutes = new Hono<AppEnv>()
ownerPropertyRoutes.use(requireRole('owner'))
ownerPropertyRoutes.get('/list', ...propertyController.listForOwner)
ownerPropertyRoutes.post('/save', ...propertyController.save)
ownerPropertyRoutes.post('/delete', ...propertyController.remove)

/** Mounted at /api/admin/properties */
export const adminPropertyRoutes = new Hono<AppEnv>()
adminPropertyRoutes.use(requireRole('admin'))
adminPropertyRoutes.get('/list', ...propertyController.listForAdmin)
adminPropertyRoutes.post('/status', ...propertyController.setStatusByAdmin)
