import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { requiredString, validateJson } from '#/helpers/validation.ts'
import { newsletterService } from './newsletter.service.ts'

const subscribeSchema = z.object({
  email: requiredString('Email', 190),
})

export const subscribe = factory.createHandlers(validateJson(subscribeSchema), async (c) => {
  await newsletterService.subscribe(c.req.valid('json').email)
  return c.json({ subscribed: true })
})
