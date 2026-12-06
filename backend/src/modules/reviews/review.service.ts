import { fail } from '#/helpers/http-error.ts'
import { bookingService } from '#/modules/bookings/booking.service.ts'
import type { User } from '#/modules/users/user.types.ts'
import { reviewRepository } from './review.repository.ts'

export interface CreateReviewInput {
  bookingId: number
  rating: number
  comment: string | null
}

/** A seeker reviews a paid booking, once. */
async function create(seeker: User, input: CreateReviewInput) {
  const booking = await bookingService.findForUser(input.bookingId, seeker)
  if (booking.status !== 'paid') {
    fail('Ulasan hanya dapat diberikan untuk booking yang sudah dibayar', 409)
  }
  if (await reviewRepository.existsForBooking(input.bookingId)) {
    fail('Anda sudah memberi ulasan untuk booking ini', 409)
  }

  await reviewRepository.create({
    bookingId: input.bookingId,
    kosId: booking.kos_id,
    seekerId: seeker.id,
    rating: input.rating,
    comment: input.comment,
  })
  return reviewRepository.findForBooking(input.bookingId)
}

export const reviewService = {
  create,
}
