import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { optionalString, requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { reviewService } from './review.service.ts'

const createReviewSchema = z.object({
  booking_id: requiredInt('booking_id', { min: 1 }),
  rating: requiredInt('Rating', { min: 1, max: 5 }),
  comment: optionalString('comment', 1000),
})

export const create = factory.createHandlers(validateJson(createReviewSchema), async (c) => {
  const input = c.req.valid('json')
  const review = await reviewService.create(currentUser(c), {
    bookingId: input.booking_id,
    rating: input.rating,
    comment: input.comment,
  })
  return c.json(review)
})
