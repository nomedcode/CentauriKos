import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { readPage } from '#/helpers/pagination.ts'
import { queryInt } from '#/helpers/request.ts'
import { optionalString, requiredInt, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { reviewService } from './review.service.ts'

const REVIEW_PAGE_SIZE = 5

const createReviewSchema = z.object({
  bookingId: requiredInt('bookingId', { min: 1 }),
  rating: requiredInt('Rating', { min: 1, max: 5 }),
  comment: optionalString('comment', 1000),
})

export const list = factory.createHandlers(async (c) => {
  const page = readPage(c, REVIEW_PAGE_SIZE, 50)
  return c.json(await reviewService.listForKos(queryInt(c, 'kosId'), c.get('user'), page))
})

export const create = factory.createHandlers(validateJson(createReviewSchema), async (c) => {
  const input = c.req.valid('json')
  const review = await reviewService.create(currentUser(c), {
    bookingId: input.bookingId,
    rating: input.rating,
    comment: input.comment,
  })
  return c.json(review)
})
