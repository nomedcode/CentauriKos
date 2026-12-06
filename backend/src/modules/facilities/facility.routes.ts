import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as facilityController from './facility.controller.ts'

/** Mounted at /api/facilities */
export const facilityRoutes = new Hono<AppEnv>()
facilityRoutes.get('/', ...facilityController.list)

/** Mounted at /api/admin/facilities */
export const adminFacilityRoutes = new Hono<AppEnv>()
adminFacilityRoutes.use(requireRole('admin'))
adminFacilityRoutes.post('/save', ...facilityController.save)
adminFacilityRoutes.post('/delete', ...facilityController.remove)
