import { factory } from '#/helpers/factory.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { dashboardService } from './dashboard.service.ts'

export const ownerStats = factory.createHandlers(async (c) => {
  return c.json(await dashboardService.getOwnerStats(currentUser(c).id))
})

export const adminStats = factory.createHandlers(async (c) => {
  return c.json(await dashboardService.getAdminStats())
})
