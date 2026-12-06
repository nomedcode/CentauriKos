import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as withdrawalController from './withdrawal.controller.ts'

/** Mounted at /api/owner/withdrawals */
export const ownerWithdrawalRoutes = new Hono<AppEnv>()
ownerWithdrawalRoutes.use(requireRole('owner'))
ownerWithdrawalRoutes.get('/balance', ...withdrawalController.ownerBalance)
ownerWithdrawalRoutes.get('/list', ...withdrawalController.listForOwner)
ownerWithdrawalRoutes.post('/request', ...withdrawalController.request)

/** Mounted at /api/admin/withdrawals */
export const adminWithdrawalRoutes = new Hono<AppEnv>()
adminWithdrawalRoutes.use(requireRole('admin'))
adminWithdrawalRoutes.get('/list', ...withdrawalController.listForAdmin)
adminWithdrawalRoutes.post('/process', ...withdrawalController.process)
