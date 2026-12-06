import { transaction } from '#/db/query.ts'
import { fail } from '#/helpers/http-error.ts'
import { formatRupiah } from '#/helpers/money.ts'
import { bookingRepository } from '#/modules/bookings/booking.repository.ts'
import { settingsService } from '#/modules/settings/settings.service.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import type { User } from '#/modules/users/user.types.ts'
import { withdrawalRepository } from './withdrawal.repository.ts'
import type { WithdrawalStatus } from './withdrawal.repository.ts'

export interface OwnerBalance {
  earned: number
  withdrawn: number
  pending_withdrawal: number
  balance: number
}

export interface ProcessWithdrawalInput {
  id: number
  action: string
  transferRef: string | null
  adminNote: string | null
}

/** Earned rent minus paid and still-requested withdrawals. */
async function getBalance(ownerId: number): Promise<OwnerBalance> {
  const earned = await bookingRepository.sumOwnerEarnings(ownerId)
  const withdrawn = await withdrawalRepository.sumForOwner(ownerId, 'paid')
  const pending = await withdrawalRepository.sumForOwner(ownerId, 'requested')
  return {
    earned,
    withdrawn,
    pending_withdrawal: pending,
    balance: earned - withdrawn - pending,
  }
}

async function getOwnerOverview(ownerId: number) {
  const { min_withdrawal: minWithdrawal } = await settingsService.getSettings()
  return {
    balance: await getBalance(ownerId),
    min_withdrawal: minWithdrawal,
    items: await withdrawalRepository.findForOwner(ownerId),
  }
}

async function request(owner: User, amount: number): Promise<void> {
  if (!owner.bank_name || !owner.bank_account_no || !owner.bank_account_name) {
    fail('Lengkapi data rekening bank terlebih dahulu', 422)
  }
  const { min_withdrawal: minWithdrawal } = await settingsService.getSettings()
  if (amount < minWithdrawal) {
    fail(`Minimal penarikan ${formatRupiah(minWithdrawal)}`, 422)
  }

  await transaction(async () => {
    // Locking the owner row serialises concurrent requests, so the balance check is reliable.
    await userRepository.lockById(owner.id)
    if (amount > (await getBalance(owner.id)).balance) {
      fail('Saldo tidak mencukupi', 422)
    }
    await withdrawalRepository.create({
      ownerId: owner.id,
      amount,
      bankName: owner.bank_name!,
      bankAccountNo: owner.bank_account_no!,
      bankAccountName: owner.bank_account_name!,
    })
  })
}

/** Admin marks a requested withdrawal as transferred (`paid`) or `rejected`. */
async function process(input: ProcessWithdrawalInput): Promise<void> {
  let changedRows: number
  if (input.action === 'paid') {
    if (!input.transferRef) {
      fail('No. referensi transfer wajib diisi', 422)
    }
    changedRows = await withdrawalRepository.markPaid(input.id, input.transferRef, input.adminNote)
  } else if (input.action === 'rejected') {
    if (!input.adminNote) {
      fail('Alasan penolakan wajib diisi', 422)
    }
    changedRows = await withdrawalRepository.markRejected(input.id, input.adminNote)
  } else {
    fail('Aksi tidak valid', 422)
  }

  if (changedRows === 0) {
    fail('Penarikan sudah diproses', 409)
  }
}

export const withdrawalService = {
  getBalance,
  getOwnerOverview,
  request,
  listForAdmin: (status: WithdrawalStatus | null) => withdrawalRepository.findAllForAdmin(status),
  process,
}
