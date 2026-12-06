import { isValidEmail } from '#/helpers/email.ts'
import { fail } from '#/helpers/http-error.ts'
import { newsletterRepository } from './newsletter.repository.ts'

async function subscribe(email: string): Promise<void> {
  const normalizedEmail = email.toLowerCase()
  if (!isValidEmail(normalizedEmail)) {
    fail('Format email tidak valid', 422)
  }
  await newsletterRepository.subscribe(normalizedEmail)
}

export const newsletterService = {
  subscribe,
}
