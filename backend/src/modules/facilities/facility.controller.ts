import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { optionalInt, optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { facilityService } from './facility.service.ts'

const saveFacilitySchema = z.object({
  id: optionalInt('id', { min: 1 }),
  name: requiredString('Nama fasilitas', 80),
  icon: optionalString('icon', 60),
})

const deleteFacilitySchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

export const list = factory.createHandlers(async (c) => {
  return c.json(await facilityService.list())
})

export const save = factory.createHandlers(validateJson(saveFacilitySchema), async (c) => {
  await facilityService.save(c.req.valid('json'))
  return c.json({ ok: true })
})

export const remove = factory.createHandlers(validateJson(deleteFacilitySchema), async (c) => {
  await facilityService.delete(c.req.valid('json').id)
  return c.json({ ok: true })
})
