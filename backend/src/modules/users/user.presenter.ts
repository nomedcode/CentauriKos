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
    bank_name: user.bank_name,
    bank_account_no: user.bank_account_no,
    bank_account_name: user.bank_account_name,
    created_at: user.created_at,
  }
}
