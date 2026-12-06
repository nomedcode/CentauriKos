import { Hono } from 'hono'
import { requireRole } from '#/middleware/require-role.ts'
import type { AppEnv } from '#/types/app-env.ts'
import * as photoController from './photo.controller.ts'

/** Mounted at /api/owner/photos */
export const ownerPhotoRoutes = new Hono<AppEnv>()
ownerPhotoRoutes.use(requireRole('owner'))
ownerPhotoRoutes.post('/upload', ...photoController.add)
ownerPhotoRoutes.post('/delete', ...photoController.remove)
ownerPhotoRoutes.post('/reorder', ...photoController.reorder)
