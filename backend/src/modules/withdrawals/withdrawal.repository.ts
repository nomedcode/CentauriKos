import { execute, query, queryNumber } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'
import type { PageRequest } from '#/helpers/pagination.ts'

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

/** WHERE clause of the admin withdrawal list (alias w). */
function adminWithdrawalWhere(status: WithdrawalStatus | null): { where: string; params: SqlValue[] } {
  return status ? { where: 'WHERE w.status = ?', params: [status] } : { where: '', params: [] }
}

export const withdrawalRepository = {
  async countForOwner(ownerId: number): Promise<number> {
    return queryNumber('SELECT COUNT(*) FROM withdrawals WHERE owner_id = ?', [ownerId])
  },

  async findForOwner(ownerId: number, page: PageRequest): Promise<Withdrawal[]> {
    const rows = await query<WithdrawalRow>(
      'SELECT * FROM withdrawals WHERE owner_id = ? ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?',
      [ownerId, page.limit, page.offset],
    )
    return rows.map(toWithdrawal)
  },

  async countForAdmin(status: WithdrawalStatus | null): Promise<number> {
    const { where, params } = adminWithdrawalWhere(status)
    return queryNumber(`SELECT COUNT(*) FROM withdrawals w ${where}`, params)
  },

  async findAllForAdmin(status: WithdrawalStatus | null, page: PageRequest): Promise<AdminWithdrawal[]> {
    const { where, params } = adminWithdrawalWhere(status)
    const rows = await query<AdminWithdrawalRow>(
      `SELECT w.*, u.name AS owner_name, u.email AS owner_email
       FROM withdrawals w
       JOIN users u ON u.id = w.owner_id
       ${where}
       ORDER BY w.created_at DESC, w.id DESC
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
