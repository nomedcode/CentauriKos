import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as roomController from './room.controller.ts'

/** Mounted at /api/owner/rooms */
export const ownerRoomRoutes = new Hono<AppEnv>()
ownerRoomRoutes.use(requireRole('owner'))
ownerRoomRoutes.post('/save', ...roomController.save)
ownerRoomRoutes.post('/delete', ...roomController.remove)
