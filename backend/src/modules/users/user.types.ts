export type Role = 'owner' | 'seeker' | 'admin'

/** A row of the `users` table. */
export interface User {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  password_hash: string
  is_active: number
  bank_name: string | null
  bank_account_no: string | null
  bank_account_name: string | null
  created_at: string
}

/** The user shape that is safe to send to the browser. */
export interface PublicUser {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  bank_name: string | null
  bank_account_no: string | null
  bank_account_name: string | null
  created_at: string
}
