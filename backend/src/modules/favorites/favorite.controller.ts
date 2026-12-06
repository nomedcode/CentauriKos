import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { favoriteService } from './favorite.service.ts'

const toggleSchema = z.object({
  kos_id: requiredInt('kos_id', { min: 1 }),
})

export const list = factory.createHandlers(async (c) => {
  return c.json(await favoriteService.list(currentUser(c).id))
})

export const toggle = factory.createHandlers(validateJson(toggleSchema), async (c) => {
  const isFavorite = await favoriteService.toggle(currentUser(c).id, c.req.valid('json').kos_id)
  return c.json({ is_favorite: isFavorite })
})
