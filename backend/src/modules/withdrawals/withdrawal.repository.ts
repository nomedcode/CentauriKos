import { execute, query, queryNumber } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import type { ColumnFilterClause } from '#/helpers/column-filters.ts'

export type WithdrawalStatus = 'requested' | 'paid' | 'rejected'

export interface NewWithdrawal {
  ownerId: number
  amount: number
  bankName: string
  bankAccountNo: string
  bankAccountName: string
}

export interface Withdrawal {
  id: number
  ownerId: number
  amount: number
  bankName: string
  bankAccountNo: string
  bankAccountName: string
  status: WithdrawalStatus
  adminNote: string | null
  transferRef: string | null
  createdAt: Date
  processedAt: Date | null
}

export interface AdminWithdrawal extends Withdrawal {
  ownerName: string
  ownerEmail: string
}

/** A row of the `withdrawals` table, as returned by `SELECT *`. */
interface WithdrawalRow {
  id: number
  owner_id: number
  amount: number
  bank_name: string
  bank_account_no: string
  bank_account_name: string
  status: WithdrawalStatus
  admin_note: string | null
  transfer_ref: string | null
  created_at: Date
  processed_at: Date | null
}

interface AdminWithdrawalRow extends WithdrawalRow {
  owner_name: string
  owner_email: string
}

function toWithdrawal(row: WithdrawalRow): Withdrawal {
  return {
    id: row.id,
    ownerId: row.owner_id,
    amount: row.amount,
    bankName: row.bank_name,
    bankAccountNo: row.bank_account_no,
    bankAccountName: row.bank_account_name,
    status: row.status,
    adminNote: row.admin_note,
    transferRef: row.transfer_ref,
    createdAt: row.created_at,
    processedAt: row.processed_at,
  }
}

function toAdminWithdrawal(row: AdminWithdrawalRow): AdminWithdrawal {
  return {
    ...toWithdrawal(row),
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
  }
}

export interface AdminWithdrawalFilters {
  status: WithdrawalStatus | null
  search: string
  /** Per-column filters from `readColumnFilters`. */
  columns: ColumnFilterClause
}

export interface OwnerWithdrawalFilters {
  search: string
  /** Per-column filters from `readColumnFilters`. */
  columns: ColumnFilterClause
}

/** WHERE clause of the owner's withdrawal history: bank, account, transfer reference or note, plus column filters. */
function ownerWithdrawalWhere(ownerId: number, filters: OwnerWithdrawalFilters): { where: string; params: SqlValue[] } {
  const where = ['owner_id = ?']
  const params: SqlValue[] = [ownerId]
  if (filters.search !== '') {
    const term = `%${filters.search}%`
    where.push('(bank_name LIKE ? OR bank_account_no LIKE ? OR transfer_ref LIKE ? OR admin_note LIKE ?)')
    params.push(term, term, term, term)
  }
  where.push(...filters.columns.conditions)
  params.push(...filters.columns.params)
  return { where: `WHERE ${where.join(' AND ')}`, params }
}

/** WHERE clause of the admin withdrawal list (aliases w and u): status plus owner or bank search. */
function adminWithdrawalWhere(filters: AdminWithdrawalFilters): { where: string; params: SqlValue[] } {
  const where: string[] = []
  const params: SqlValue[] = []
  if (filters.status) {
    where.push('w.status = ?')
    params.push(filters.status)
  }
  if (filters.search !== '') {
    const term = `%${filters.search}%`
    where.push('(u.name LIKE ? OR u.email LIKE ? OR w.bank_name LIKE ? OR w.bank_account_no LIKE ? OR w.bank_account_name LIKE ? OR w.transfer_ref LIKE ?)')
    params.push(term, term, term, term, term, term)
  }
  where.push(...filters.columns.conditions)
  params.push(...filters.columns.params)
  return { where: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '', params }
}

export const withdrawalRepository = {
  async countForOwner(ownerId: number, filters: OwnerWithdrawalFilters): Promise<number> {
    const { where, params } = ownerWithdrawalWhere(ownerId, filters)
    return queryNumber(`SELECT COUNT(*) FROM withdrawals ${where}`, params)
  },

  /** `sort` is an ORDER BY clause built by `readSort`. */
  async findForOwner(ownerId: number, filters: OwnerWithdrawalFilters, page: PageRequest, sort: string): Promise<Withdrawal[]> {
    const { where, params } = ownerWithdrawalWhere(ownerId, filters)
    const rows = await query<WithdrawalRow>(`SELECT * FROM withdrawals ${where} ORDER BY ${sort} LIMIT ? OFFSET ?`, [
      ...params,
      page.limit,
      page.offset,
    ])
    return rows.map(toWithdrawal)
  },

  async countForAdmin(filters: AdminWithdrawalFilters): Promise<number> {
    const { where, params } = adminWithdrawalWhere(filters)
    return queryNumber(`SELECT COUNT(*) FROM withdrawals w JOIN users u ON u.id = w.owner_id ${where}`, params)
  },

  /** `sort` is an ORDER BY clause built by `readSort`. */
  async findAllForAdmin(filters: AdminWithdrawalFilters, page: PageRequest, sort: string): Promise<AdminWithdrawal[]> {
    const { where, params } = adminWithdrawalWhere(filters)
    const rows = await query<AdminWithdrawalRow>(
      `SELECT w.*, u.name AS owner_name, u.email AS owner_email
       FROM withdrawals w
       JOIN users u ON u.id = w.owner_id
       ${where}
       ORDER BY ${sort}
       LIMIT ? OFFSET ?`,
      [...params, page.limit, page.offset],
    )
    return rows.map(toAdminWithdrawal)
  },

  sumForOwner(ownerId: number, status: WithdrawalStatus): Promise<number> {
    return queryNumber('SELECT COALESCE(SUM(amount), 0) FROM withdrawals WHERE owner_id = ? AND status = ?', [ownerId, status])
  },

  countRequested(): Promise<number> {
    return queryNumber("SELECT COUNT(*) FROM withdrawals WHERE status = 'requested'")
  },

  sumRequested(): Promise<number> {
    return queryNumber("SELECT COALESCE(SUM(amount), 0) FROM withdrawals WHERE status = 'requested'")
  },

  async create(withdrawal: NewWithdrawal): Promise<void> {
    await execute('INSERT INTO withdrawals (owner_id, amount, bank_name, bank_account_no, bank_account_name) VALUES (?, ?, ?, ?, ?)', [
      withdrawal.ownerId,
      withdrawal.amount,
      withdrawal.bankName,
      withdrawal.bankAccountNo,
      withdrawal.bankAccountName,
    ])
  },

  /** Returns the number of changed rows (0 when it was already processed). */
  async markPaid(id: number, transferRef: string, adminNote: string | null): Promise<number> {
    const result = await execute(
      "UPDATE withdrawals SET status = 'paid', transfer_ref = ?, admin_note = ?, processed_at = NOW() WHERE id = ? AND status = 'requested'",
      [transferRef, adminNote, id],
    )
    return result.affectedRows
  },

  /** Returns the number of changed rows (0 when it was already processed). */
  async markRejected(id: number, adminNote: string): Promise<number> {
    const result = await execute(
      "UPDATE withdrawals SET status = 'rejected', admin_note = ?, processed_at = NOW() WHERE id = ? AND status = 'requested'",
      [adminNote, id],
    )
    return result.affectedRows
  },
}
