import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { HttpError } from '#/helpers/http-error.ts'

/** Converts thrown errors into `{ error: message }` JSON responses. */
export function handleError(error: Error, c: Context) {
  if (error instanceof HttpError) {
    return c.json({ error: error.message }, error.status)
  }
  if (error instanceof HTTPException) {
    return c.json({ error: 'Permintaan tidak valid' }, error.status)
  }

  console.error(error)
  return c.json({ error: 'Terjadi kesalahan pada server' }, 500)
}

export function handleNotFound(c: Context) {
  return c.json({ error: 'Halaman tidak ditemukan' }, 404)
}
