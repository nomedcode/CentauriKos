import { execute } from '#/db/query.ts'

export const newsletterRepository = {
  /** Adds an email; does nothing when it is already subscribed. */
  async subscribe(email: string): Promise<void> {
    await execute('INSERT IGNORE INTO newsletter_subscribers (email) VALUES (?)', [email])
  },
}
