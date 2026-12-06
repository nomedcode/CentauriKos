import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as authController from './auth.controller.ts'

/** Mounted at /api/auth */
export const authRoutes = new Hono<AppEnv>()
authRoutes.get('/me', ...authController.me)
authRoutes.post('/login', ...authController.login)
authRoutes.post('/register', ...authController.register)
authRoutes.post('/profile', requireRole(), ...authController.updateProfile)
authRoutes.post('/avatar', requireRole(), ...authController.updateAvatar)

/** Mounted at /api/owner/bank */
export const ownerBankRoutes = new Hono<AppEnv>()
ownerBankRoutes.post('/', requireRole('owner'), ...authController.updateBankAccount)
