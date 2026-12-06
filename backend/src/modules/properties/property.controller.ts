import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { queryInt, queryString } from '#/helpers/request.ts'
import { idList, optionalInt, optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import type { SearchSort } from './property.repository.ts'
import { propertyService } from './property.service.ts'
import { KOS_TYPES } from './property.types.ts'
import type { KosType } from './property.types.ts'

const MAX_PAGE_SIZE = 48
const DEFAULT_PAGE_SIZE = 12
const SORTS: SearchSort[] = ['termurah', 'termahal', 'rating']

const saveKosSchema = z.object({
  id: optionalInt('id', { min: 1 }),
  name: requiredString('Nama kos', 150),
  type: requiredString('Tipe kos', 10),
  status: optionalString('status', 10),
  regionCode: optionalString('regionCode', 13),
  postalCode: optionalString('postalCode', 10),
  address: requiredString('Alamat jalan', 255),
  description: optionalString('description', 5000),
  rules: optionalString('rules', 5000),
  facilities: idList('Fasilitas'),
})

const idSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

const adminStatusSchema = z.object({
  id: requiredInt('id', { min: 1 }),
  status: requiredString('status', 10),
})

export const search = factory.createHandlers(async (c) => {
  const type = queryString(c, 'type') as KosType
  const sort = queryString(c, 'sort') as SearchSort
  const facilityIds = queryString(c, 'facilities')
    .split(',')
    .map((id) => Number.parseInt(id, 10))
    .filter((id) => Number.isInteger(id) && id > 0)

  const filters = {
    search: queryString(c, 'q'),
    city: queryString(c, 'city'),
    type: KOS_TYPES.includes(type) ? type : null,
    facilityIds,
    minPrice: queryInt(c, 'minPrice'),
    maxPrice: queryInt(c, 'maxPrice'),
    availableOnly: queryString(c, 'available') === '1',
    sort: SORTS.includes(sort) ? sort : ('terbaru' as const),
    viewerId: c.get('user')?.id ?? 0,
  }
  const page = {
    page: Math.max(1, queryInt(c, 'page', 1)),
    limit: Math.min(MAX_PAGE_SIZE, Math.max(1, queryInt(c, 'limit', DEFAULT_PAGE_SIZE))),
  }

  return c.json(await propertyService.search(filters, page))
})

export const detail = factory.createHandlers(async (c) => {
  return c.json(await propertyService.getDetail(queryInt(c, 'id'), c.get('user')))
})

export const cities = factory.createHandlers(async (c) => {
  return c.json(await propertyService.listCities())
})

export const listForOwner = factory.createHandlers(async (c) => {
  return c.json(await propertyService.listForOwner(currentUser(c).id))
})

export const save = factory.createHandlers(validateJson(saveKosSchema), async (c) => {
  const input = c.req.valid('json')
  const id = await propertyService.save(currentUser(c).id, {
    id: input.id,
    name: input.name,
    type: input.type,
    status: input.status,
    regionCode: input.regionCode,
    postalCode: input.postalCode,
    address: input.address,
    description: input.description,
    rules: input.rules,
    facilityIds: input.facilities,
  })
  return c.json({ id })
})

export const remove = factory.createHandlers(validateJson(idSchema), async (c) => {
  await propertyService.remove(currentUser(c).id, c.req.valid('json').id)
  return c.json({ ok: true })
})

export const listForAdmin = factory.createHandlers(async (c) => {
  return c.json(await propertyService.listForAdmin(queryString(c, 'q')))
})

export const setStatusByAdmin = factory.createHandlers(validateJson(adminStatusSchema), async (c) => {
  const input = c.req.valid('json')
  await propertyService.setStatusByAdmin(input.id, input.status)
  return c.json({ ok: true })
})
