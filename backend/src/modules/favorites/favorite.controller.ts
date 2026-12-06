import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { favoriteService } from './favorite.service.ts'

const FAVORITE_PAGE_SIZE = 12

const toggleSchema = z.object({
  kosId: requiredInt('kosId', { min: 1 }),
})

export const list = factory.createHandlers(async (c) => {
  return c.json(await favoriteService.list(currentUser(c).id, readPage(c, FAVORITE_PAGE_SIZE, 48)))
})

export const toggle = factory.createHandlers(validateJson(toggleSchema), async (c) => {
  const isFavorite = await favoriteService.toggle(currentUser(c).id, c.req.valid('json').kosId)
  return c.json({ isFavorite })
})
