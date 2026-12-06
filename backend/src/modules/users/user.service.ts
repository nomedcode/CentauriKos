import { fail } from '#/helpers/http-error.ts'
import { toPage } from '#/helpers/pagination.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import type { User } from './user.types.ts'
import { userRepository } from './user.repository.ts'
import type { AdminUserFilters } from './user.repository.ts'

/** Admin activates/deactivates a user. Returns the new state. */
async function toggleActive(admin: User, userId: number): Promise<boolean> {
  if (userId === admin.id) {
    fail('Tidak dapat menonaktifkan akun sendiri', 422)
  }
  return userRepository.toggleActive(userId)
}

async function listForAdmin(filters: AdminUserFilters, page: PageRequest, sort: string) {
  const total = await userRepository.countForAdmin(filters)
  return toPage(await userRepository.listForAdmin(filters, page, sort), total, page)
}

export const userService = {
  listForAdmin,
  toggleActive,
}
