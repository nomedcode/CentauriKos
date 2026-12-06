import { factory } from '#/helpers/factory.ts'
import { queryString } from '#/helpers/request.ts'
import { regionService } from './region.service.ts'

export const list = factory.createHandlers(async (c) => {
  return c.json(await regionService.listRegions(queryString(c, 'parent')))
})
