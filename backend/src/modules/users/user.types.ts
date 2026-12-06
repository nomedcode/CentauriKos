export type Role = 'owner' | 'seeker' | 'admin'

/** A user account (a row of the `users` table). */
export interface User {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  passwordHash: string
  isActive: number
  bankName: string | null
  bankAccountNo: string | null
  bankAccountName: string | null
  createdAt: Date
}

/** The user shape that is safe to send to the browser. */
export interface PublicUser {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  bankName: string | null
  bankAccountNo: string | null
  bankAccountName: string | null
  createdAt: Date
}
