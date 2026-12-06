import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { idList, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { photoService } from './photo.service.ts'

const addPhotoSchema = z.object({
  kosId: requiredInt('kosId', { min: 1 }),
  key: requiredString('File', 255),
})

const deletePhotoSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

const reorderPhotosSchema = z.object({
  kosId: requiredInt('kosId', { min: 1 }),
  ids: idList('Urutan foto'),
})

export const add = factory.createHandlers(validateJson(addPhotoSchema), async (c) => {
  const input = c.req.valid('json')
  return c.json(await photoService.add(currentUser(c).id, input.kosId, input.key))
})

export const remove = factory.createHandlers(validateJson(deletePhotoSchema), async (c) => {
  await photoService.remove(currentUser(c).id, c.req.valid('json').id)
  return c.json({ ok: true })
})

export const reorder = factory.createHandlers(validateJson(reorderPhotosSchema), async (c) => {
  const input = c.req.valid('json')
  await photoService.reorder(currentUser(c).id, input.kosId, input.ids)
  return c.json({ ok: true })
})
