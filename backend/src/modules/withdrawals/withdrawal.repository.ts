import { execute, query, queryNumber } from '#/db/query.ts'
import type { SqlValue } from '#/db/query.ts'

export type WithdrawalStatus = 'requested' | 'paid' | 'rejected'

export interface NewWithdrawal {
  ownerId: number
  amount: number
  bankName: string
  bankAccountNo: string
  bankAccountName: string
}

export const withdrawalRepository = {
  findForOwner(ownerId: number): Promise<Record<string, unknown>[]> {
    return query<Record<string, unknown>>('SELECT * FROM withdrawals WHERE owner_id = ? ORDER BY created_at DESC', [ownerId])
  },

  findAllForAdmin(status: WithdrawalStatus | null): Promise<Record<string, unknown>[]> {
    const params: SqlValue[] = []
    let where = ''
    if (status) {
      where = 'WHERE w.status = ?'
      params.push(status)
    }
    return query<Record<string, unknown>>(
      `SELECT w.*, u.name AS owner_name, u.email AS owner_email
       FROM withdrawals w
       JOIN users u ON u.id = w.owner_id
       ${where}
       ORDER BY w.created_at DESC
       LIMIT 500`,
      params,
    )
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
