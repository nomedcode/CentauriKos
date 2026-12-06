import { fail } from '#/helpers/http-error.ts'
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

export const userService = {
  listForAdmin: (filters: AdminUserFilters) => userRepository.listForAdmin(filters),
  toggleActive,
}
