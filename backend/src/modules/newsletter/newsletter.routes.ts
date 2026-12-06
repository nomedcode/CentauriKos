import { Hono } from 'hono'
import type { AppEnv } from '#/types/app-env.ts'
import * as newsletterController from './newsletter.controller.ts'

/** Mounted at /api/newsletter */
export const newsletterRoutes = new Hono<AppEnv>()
newsletterRoutes.post('/subscribe', ...newsletterController.subscribe)
