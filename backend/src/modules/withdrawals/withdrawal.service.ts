import { transaction } from '#/db/query.ts'
import { fail } from '#/helpers/http-error.ts'
import { formatRupiah } from '#/helpers/money.ts'
import { toPage } from '#/helpers/pagination.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import { bookingRepository } from '#/modules/bookings/booking.repository.ts'
import { settingsService } from '#/modules/settings/settings.service.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import type { User } from '#/modules/users/user.types.ts'
import { withdrawalRepository } from './withdrawal.repository.ts'
import type { AdminWithdrawalFilters, OwnerWithdrawalFilters, WithdrawalStatus } from './withdrawal.repository.ts'

export interface OwnerBalance {
  earned: number
  withdrawn: number
  pendingWithdrawal: number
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
    pendingWithdrawal: pending,
    balance: earned - withdrawn - pending,
  }
}

/** The owner's balance and the minimum withdrawal amount. */
async function getOwnerBalance(ownerId: number) {
  const { minWithdrawal } = await settingsService.getSettings()
  return {
    balance: await getBalance(ownerId),
    minWithdrawal,
  }
}

async function listForOwner(ownerId: number, filters: OwnerWithdrawalFilters, page: PageRequest, sort: string) {
  const total = await withdrawalRepository.countForOwner(ownerId, filters)
  return toPage(await withdrawalRepository.findForOwner(ownerId, filters, page, sort), total, page)
}

async function listForAdmin(filters: AdminWithdrawalFilters, page: PageRequest, sort: string) {
  const total = await withdrawalRepository.countForAdmin(filters)
  return toPage(await withdrawalRepository.findAllForAdmin(filters, page, sort), total, page)
}

async function request(owner: User, amount: number): Promise<void> {
  if (!owner.bankName || !owner.bankAccountNo || !owner.bankAccountName) {
    fail('Lengkapi data rekening bank terlebih dahulu', 422)
  }
  const { minWithdrawal } = await settingsService.getSettings()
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
      bankName: owner.bankName!,
      bankAccountNo: owner.bankAccountNo!,
      bankAccountName: owner.bankAccountName!,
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
  getOwnerBalance,
  listForOwner,
  request,
  listForAdmin,
  process,
}
