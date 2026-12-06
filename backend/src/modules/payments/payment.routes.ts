import { Hono } from 'hono'
import { demoModeOnly } from '#/middleware/demo-mode-only.ts'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as paymentController from './payment.controller.ts'

/** Mounted at /api/payments */
export const paymentRoutes = new Hono<AppEnv>()
paymentRoutes.post('/create', requireRole('seeker'), ...paymentController.create)
paymentRoutes.post('/reconcile', requireRole('seeker', 'owner', 'admin'), ...paymentController.reconcile)
paymentRoutes.post('/demo-pay', demoModeOnly, requireRole('seeker'), ...paymentController.payDemo)
paymentRoutes.post('/doku-notify', ...paymentController.dokuNotify)
