import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { optionalInt, optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { roomService } from './room.service.ts'

const saveRoomSchema = z.object({
  id: optionalInt('id', { min: 1 }),
  kosId: requiredInt('kosId', { min: 1 }),
  name: requiredString('Nama tipe kamar', 100),
  size: optionalString('size', 40),
  description: optionalString('description', 2000),
  priceMonthly: requiredInt('Harga per bulan', { min: 10_000, max: 100_000_000 }),
  totalUnits: requiredInt('Jumlah kamar', { min: 1, max: 1000 }),
})

const deleteRoomSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

export const save = factory.createHandlers(validateJson(saveRoomSchema), async (c) => {
  const input = c.req.valid('json')
  const id = await roomService.save(currentUser(c).id, input.kosId, input.id, {
    name: input.name,
    size: input.size,
    description: input.description,
    priceMonthly: input.priceMonthly,
    totalUnits: input.totalUnits,
  })
  return c.json({ id })
})

export const remove = factory.createHandlers(validateJson(deleteRoomSchema), async (c) => {
  await roomService.remove(currentUser(c).id, c.req.valid('json').id)
  return c.json({ ok: true })
})
