import type { ContentfulStatusCode } from 'hono/utils/http-status'

/** An error whose message is safe to show to the user (always Bahasa Indonesia). */
export class HttpError extends Error {
  readonly status: ContentfulStatusCode

  constructor(message: string, status: ContentfulStatusCode = 400) {
    super(message)
    this.name = 'HttpError'
    this.status = status
  }
}

/** Stops the request with a user-facing error message and HTTP status. */
export function fail(message: string, status: ContentfulStatusCode = 400): never {
  throw new HttpError(message, status)
}
