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
  // A paused Aurora writer can take longer to resume than the MySQL connection timeout.
  if ('code' in error && error.code === 'ETIMEDOUT' && 'syscall' in error && error.syscall === 'connect') {
    c.header('Cache-Control', 'no-store')
    return c.json({
      code: 'DATABASE_UNAVAILABLE',
      error: 'Basis data belum siap. Coba lagi sebentar.',
    }, 503)
  }
  return c.json({ error: 'Terjadi kesalahan pada server' }, 500)
}

export function handleNotFound(c: Context) {
  return c.json({ error: 'Halaman tidak ditemukan' }, 404)
}
