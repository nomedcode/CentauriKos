import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { queryString } from '#/helpers/request.ts'
import { optionalString, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import type { WithdrawalStatus } from './withdrawal.repository.ts'
import { withdrawalService } from './withdrawal.service.ts'

const WITHDRAWAL_STATUSES: WithdrawalStatus[] = ['requested', 'paid', 'rejected']

const requestSchema = z.object({
  amount: requiredInt('Nominal', { min: 1 }),
})

const processSchema = z.object({
  id: requiredInt('id', { min: 1 }),
  action: requiredString('action', 10),
  transfer_ref: optionalString('No. referensi transfer', 100),
  admin_note: optionalString('Catatan', 500),
})

export const ownerOverview = factory.createHandlers(async (c) => {
  return c.json(await withdrawalService.getOwnerOverview(currentUser(c).id))
})

export const request = factory.createHandlers(validateJson(requestSchema), async (c) => {
  await withdrawalService.request(currentUser(c), c.req.valid('json').amount)
  return c.json({ ok: true })
})

export const listForAdmin = factory.createHandlers(async (c) => {
  const status = queryString(c, 'status') as WithdrawalStatus
  return c.json(await withdrawalService.listForAdmin(WITHDRAWAL_STATUSES.includes(status) ? status : null))
})

export const process = factory.createHandlers(validateJson(processSchema), async (c) => {
  const input = c.req.valid('json')
  await withdrawalService.process({
    id: input.id,
    action: input.action,
    transferRef: input.transfer_ref,
    adminNote: input.admin_note,
  })
  return c.json({ ok: true })
})
