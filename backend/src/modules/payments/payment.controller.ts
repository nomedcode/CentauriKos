import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { paymentService } from './payment.service.ts'

const bookingIdSchema = z.object({
  booking_id: requiredInt('booking_id', { min: 1 }),
})

export const create = factory.createHandlers(validateJson(bookingIdSchema), async (c) => {
  return c.json(await paymentService.create(currentUser(c), c.req.valid('json').booking_id))
})

export const reconcile = factory.createHandlers(validateJson(bookingIdSchema), async (c) => {
  return c.json(await paymentService.reconcile(currentUser(c), c.req.valid('json').booking_id))
})

export const payDemo = factory.createHandlers(validateJson(bookingIdSchema), async (c) => {
  return c.json(await paymentService.payDemo(currentUser(c), c.req.valid('json').booking_id))
})

/** DOKU server-to-server callback. Responds in DOKU's SNAP format. */
export const dokuNotify = factory.createHandlers(async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const result = await paymentService.handleNotification(typeof body === 'object' && body !== null ? body : {}, c.req.query())
  return c.json({ responseCode: result.responseCode, responseMessage: result.responseMessage }, result.status)
})
