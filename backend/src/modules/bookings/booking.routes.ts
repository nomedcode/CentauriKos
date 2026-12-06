import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as bookingController from './booking.controller.ts'

/** Mounted at /api/bookings */
export const bookingRoutes = new Hono<AppEnv>()
bookingRoutes.get('/quote', ...bookingController.quote)
bookingRoutes.get('/list', requireRole('seeker', 'owner', 'admin'), ...bookingController.list)
bookingRoutes.get('/detail', requireRole(), ...bookingController.detail)
bookingRoutes.post('/create', requireRole('seeker'), ...bookingController.create)
bookingRoutes.post('/approve', requireRole('owner'), ...bookingController.approve)
bookingRoutes.post('/reject', requireRole('owner'), ...bookingController.reject)
bookingRoutes.post('/cancel', requireRole('seeker'), ...bookingController.cancel)
