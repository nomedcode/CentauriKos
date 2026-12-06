import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as dashboardController from './dashboard.controller.ts'

/** Mounted at /api/owner/stats */
export const ownerStatsRoutes = new Hono<AppEnv>()
ownerStatsRoutes.get('/', requireRole('owner'), ...dashboardController.ownerStats)

/** Mounted at /api/admin/stats */
export const adminStatsRoutes = new Hono<AppEnv>()
adminStatsRoutes.get('/', requireRole('admin'), ...dashboardController.adminStats)
