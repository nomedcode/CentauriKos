import { Hono } from 'hono'
import type { AppEnv } from '#/types/app-env.ts'
import * as regionController from './region.controller.ts'

/** Mounted at /api/regions */
export const regionRoutes = new Hono<AppEnv>()
regionRoutes.get('/', ...regionController.list)
