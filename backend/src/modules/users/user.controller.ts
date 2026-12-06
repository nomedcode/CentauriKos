import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { readSort } from '#/helpers/sorting.ts'
import { readColumnFilters } from '#/helpers/column-filters.ts'
import { queryString } from '#/helpers/request.ts'
import { requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import type { Role } from './user.types.ts'
import { userService } from './user.service.ts'

const ROLES: Role[] = ['owner', 'seeker', 'admin']

const USER_PAGE_SIZE = 20

const USER_SORT_COLUMNS = {
  name: 'name',
  email: 'email',
  phone: 'phone',
  role: 'role',
  createdAt: 'created_at',
  isActive: 'is_active',
}
// `role` has its own parameter, so it is not listed here.
const USER_FILTER_COLUMNS = {
  name: { sql: 'name', match: 'contains' },
  email: { sql: 'email', match: 'contains' },
  phone: { sql: 'phone', match: 'contains' },
  isActive: { sql: 'is_active', match: 'equals' },
} as const
const USER_SORT = { defaultKey: 'createdAt', defaultDirection: 'desc', tiebreaker: 'id' } as const

const toggleSchema = z.object({
  id: requiredInt('id', { min: 1 }),
})

export const listForAdmin = factory.createHandlers(async (c) => {
  const role = queryString(c, 'role') as Role
  const users = await userService.listForAdmin({
    role: ROLES.includes(role) ? role : null,
    search: queryString(c, 'q'),
    columns: readColumnFilters(c, USER_FILTER_COLUMNS),
  }, readPage(c, USER_PAGE_SIZE), readSort(c, USER_SORT_COLUMNS, USER_SORT))
  return c.json(users)
})

export const toggleActive = factory.createHandlers(validateJson(toggleSchema), async (c) => {
  const isActive = await userService.toggleActive(currentUser(c), c.req.valid('json').id)
  return c.json({ isActive })
})
