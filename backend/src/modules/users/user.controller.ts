import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { queryString } from '#/helpers/request.ts'
import { requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import type { Role } from './user.types.ts'
import { userService } from './user.service.ts'

const ROLES: Role[] = ['owner', 'seeker', 'admin']

const USER_PAGE_SIZE = 20

const toggleSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

export const listForAdmin = factory.createHandlers(async (c) => {
  const role = queryString(c, 'role') as Role
  const users = await userService.listForAdmin({
    role: ROLES.includes(role) ? role : null,
    search: queryString(c, 'q'),
  }, readPage(c, USER_PAGE_SIZE))
  return c.json(users)
})

export const toggleActive = factory.createHandlers(validateJson(toggleSchema), async (c) => {
  const isActive = await userService.toggleActive(currentUser(c), c.req.valid('json').id)
  return c.json({ isActive })
})
