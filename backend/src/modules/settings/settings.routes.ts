import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as settingsController from './settings.controller.ts'

/** Mounted at /api/config */
export const configRoutes = new Hono<AppEnv>()
configRoutes.get('/', ...settingsController.getConfig)

/** Mounted at /api/admin/settings */
export const adminSettingsRoutes = new Hono<AppEnv>()
adminSettingsRoutes.use(requireRole('admin'))
adminSettingsRoutes.post('/save', ...settingsController.saveSettings)
