import { execute, query, queryOne, queryValue } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import type { ColumnFilterClause } from '#/helpers/column-filters.ts'
import type { Role, User } from './user.types.ts'

export interface NewUser {
  role: Role
  name: string
  email: string
  phone: string | null
  passwordHash: string
}

export interface BankAccount {
  bankName: string
  bankAccountNo: string
  bankAccountName: string
}

export interface AdminUserFilters {
  role: Role | null
  search: string
  /** Per-column filters from `readColumnFilters`. */
  columns: ColumnFilterClause
}

export interface AdminUserListItem {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  isActive: number
  createdAt: Date
}

/** A row of the `users` table, as returned by `SELECT *`. */
interface UserRow {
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
  created_at: Date
}

interface AdminUserListRow {
  id: number
  role: Role
  name: string
  email: string
  phone: string | null
  avatar: string | null
  is_active: number
  created_at: Date
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    phone: row.phone,
    avatar: row.avatar,
    passwordHash: row.password_hash,
    isActive: row.is_active,
    bankName: row.bank_name,
    bankAccountNo: row.bank_account_no,
    bankAccountName: row.bank_account_name,
    createdAt: row.created_at,
  }
}

function toAdminUserListItem(row: AdminUserListRow): AdminUserListItem {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    phone: row.phone,
    avatar: row.avatar,
    isActive: row.is_active,
    createdAt: row.created_at,
  }
}

async function findOneUser(sql: string, params: SqlValue[]): Promise<User | null> {
  const row = await queryOne<UserRow>(sql, params)
  return row ? toUser(row) : null
}

/** WHERE clause of the admin user list: role and name/email search. */
function adminUserWhere(filters: AdminUserFilters): { where: string; params: SqlValue[] } {
  const where = ['1 = 1']
  const params: SqlValue[] = []

  if (filters.role) {
    where.push('role = ?')
    params.push(filters.role)
  }
  if (filters.search !== '') {
    where.push('(name LIKE ? OR email LIKE ?)')
    params.push(`%${filters.search}%`, `%${filters.search}%`)
  }
  where.push(...filters.columns.conditions)
  params.push(...filters.columns.params)
  return { where: where.join(' AND '), params }
}

export const userRepository = {
  findById(id: number): Promise<User | null> {
    return findOneUser('SELECT * FROM users WHERE id = ?', [id])
  },

  findActiveById(id: number): Promise<User | null> {
    return findOneUser('SELECT * FROM users WHERE id = ? AND is_active = 1', [id])
  },

  findByEmail(email: string): Promise<User | null> {
    return findOneUser('SELECT * FROM users WHERE email = ?', [email])
  },

  async emailExists(email: string): Promise<boolean> {
    return (await queryValue('SELECT id FROM users WHERE email = ?', [email])) !== null
  },

  async avatarInUse(path: string): Promise<boolean> {
    return (await queryValue('SELECT id FROM users WHERE avatar = ? LIMIT 1', [path])) !== null
  },

  async hasAdmin(): Promise<boolean> {
    return (await queryValue("SELECT id FROM users WHERE role = 'admin' LIMIT 1")) !== null
  },

  async create(user: NewUser): Promise<number> {
    const result = await execute('INSERT INTO users (role, name, email, phone, password_hash) VALUES (?, ?, ?, ?, ?)', [
      user.role,
      user.name,
      user.email,
      user.phone,
      user.passwordHash,
    ])
    return result.insertId
  },

  async updateProfile(id: number, name: string, phone: string): Promise<void> {
    await execute('UPDATE users SET name = ?, phone = ? WHERE id = ?', [name, phone, id])
  },

  async updatePassword(id: number, passwordHash: string): Promise<void> {
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id])
  },

  async updateAvatar(id: number, avatar: string): Promise<void> {
    await execute('UPDATE users SET avatar = ? WHERE id = ?', [avatar, id])
  },

  async updateBankAccount(id: number, bank: BankAccount): Promise<void> {
    await execute('UPDATE users SET bank_name = ?, bank_account_no = ?, bank_account_name = ? WHERE id = ?', [
      bank.bankName,
      bank.bankAccountNo,
      bank.bankAccountName,
      id,
    ])
  },

  /** Locks the user row until the current transaction ends. */
  async lockById(id: number): Promise<void> {
    await query('SELECT id FROM users WHERE id = ? FOR UPDATE', [id])
  },

  async countForAdmin(filters: AdminUserFilters): Promise<number> {
    const { where, params } = adminUserWhere(filters)
    return Number(await queryValue(`SELECT COUNT(*) FROM users WHERE ${where}`, params))
  },

  /** `sort` is an ORDER BY clause built by `readSort`. */
  async listForAdmin(filters: AdminUserFilters, page: PageRequest, sort: string): Promise<AdminUserListItem[]> {
    const { where, params } = adminUserWhere(filters)
    const rows = await query<AdminUserListRow>(
      `SELECT id, role, name, email, phone, avatar, is_active, created_at
       FROM users
       WHERE ${where}
       ORDER BY ${sort}
       LIMIT ? OFFSET ?`,
      [...params, page.limit, page.offset],
    )
    return rows.map(toAdminUserListItem)
  },

  async toggleActive(id: number): Promise<boolean> {
    await execute('UPDATE users SET is_active = 1 - is_active WHERE id = ?', [id])
    return Boolean(await queryValue('SELECT is_active FROM users WHERE id = ?', [id]))
  },

  async countByRole(role: Role): Promise<number> {
    return Number(await queryValue('SELECT COUNT(*) FROM users WHERE role = ?', [role]))
  },
}
