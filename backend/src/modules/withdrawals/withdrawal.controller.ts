import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { readSort } from '#/helpers/sorting.ts'
import { readColumnFilters } from '#/helpers/column-filters.ts'
import { queryString } from '#/helpers/request.ts'
import { optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import type { WithdrawalStatus } from './withdrawal.repository.ts'
import { withdrawalService } from './withdrawal.service.ts'

const WITHDRAWAL_STATUSES: WithdrawalStatus[] = ['requested', 'paid', 'rejected']
const WITHDRAWAL_PAGE_SIZE = 20

const OWNER_SORT_COLUMNS = {
  createdAt: 'created_at',
  amount: 'amount',
  bank: 'bank_name',
  status: 'status',
  note: "CONCAT_WS(' ', transfer_ref, admin_note)",
}
const ADMIN_SORT_COLUMNS = {
  createdAt: 'w.created_at',
  owner: 'u.name',
  amount: 'w.amount',
  bank: 'w.bank_name',
  status: 'w.status',
  note: "CONCAT_WS(' ', w.transfer_ref, w.admin_note)",
}
const OWNER_FILTER_COLUMNS = {
  bank: { sql: "CONCAT_WS(' ', bank_name, bank_account_no)", match: 'contains' },
  status: { sql: 'status', match: 'equals' },
} as const
// `status` has its own parameter (defaults to "requested"), so it is not listed here.
const ADMIN_FILTER_COLUMNS = {
  owner: { sql: "CONCAT_WS(' ', u.name, u.email)", match: 'contains' },
  bank: { sql: "CONCAT_WS(' ', w.bank_name, w.bank_account_no, w.bank_account_name)", match: 'contains' },
} as const
const OWNER_SORT = { defaultKey: 'createdAt', defaultDirection: 'desc', tiebreaker: 'id' } as const
const ADMIN_SORT = { defaultKey: 'createdAt', defaultDirection: 'desc', tiebreaker: 'w.id' } as const

const requestSchema = z.object({
  amount: requiredInt('Nominal', { min: 1 }),
})

const processSchema = z.object({
  id: requiredInt('id', { min: 1 }),
  action: requiredString('action', 10),
  transferRef: optionalString('No. referensi transfer', 100),
  adminNote: optionalString('Catatan', 500),
})

export const ownerBalance = factory.createHandlers(async (c) => {
  return c.json(await withdrawalService.getOwnerBalance(currentUser(c).id))
})

export const listForOwner = factory.createHandlers(async (c) => {
  const page = readPage(c, WITHDRAWAL_PAGE_SIZE)
  const sort = readSort(c, OWNER_SORT_COLUMNS, OWNER_SORT)
  const filters = { search: queryString(c, 'q'), columns: readColumnFilters(c, OWNER_FILTER_COLUMNS) }
  return c.json(await withdrawalService.listForOwner(currentUser(c).id, filters, page, sort))
})

export const request = factory.createHandlers(validateJson(requestSchema), async (c) => {
  await withdrawalService.request(currentUser(c), c.req.valid('json').amount)
  return c.json({ ok: true })
})

export const listForAdmin = factory.createHandlers(async (c) => {
  const status = queryString(c, 'status') as WithdrawalStatus
  const filters = {
    status: WITHDRAWAL_STATUSES.includes(status) ? status : null,
    search: queryString(c, 'q'),
    columns: readColumnFilters(c, ADMIN_FILTER_COLUMNS),
  }
  const page = readPage(c, WITHDRAWAL_PAGE_SIZE)
  return c.json(await withdrawalService.listForAdmin(filters, page, readSort(c, ADMIN_SORT_COLUMNS, ADMIN_SORT)))
})

export const process = factory.createHandlers(validateJson(processSchema), async (c) => {
  const input = c.req.valid('json')
  await withdrawalService.process({
    id: input.id,
    action: input.action,
    transferRef: input.transferRef,
    adminNote: input.adminNote,
  })
  return c.json({ ok: true })
})
