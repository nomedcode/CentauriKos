import type { PublicUser, User } from './user.types.ts'

/** Removes private fields (password hash, flags) from a user row. */
export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    bankName: user.bankName,
    bankAccountNo: user.bankAccountNo,
    bankAccountName: user.bankAccountName,
    createdAt: user.createdAt,
  }
}
