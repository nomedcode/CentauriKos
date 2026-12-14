import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HttpError } from '#/helpers/http-error.ts'
import { handleError } from '#/middleware/error-handler.ts'

function respondTo(error: Error) {
  const app = new Hono()
  app.onError(handleError)
  app.get('/', () => { throw error })
  return app.request('/')
}

describe('API error handler', () => {
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}) })
  afterEach(() => { vi.restoreAllMocks() })

  it('marks a MySQL connection timeout as a temporary failure and forbids caching', async () => {
    const error = Object.assign(new Error('connect ETIMEDOUT'), {
      code: 'ETIMEDOUT',
      syscall: 'connect',
    })
    const response = await respondTo(error)

    expect(response.status).toBe(503)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    expect(await response.json()).toEqual({
      code: 'DATABASE_UNAVAILABLE',
      error: 'Basis data belum siap. Coba lagi sebentar.',
    })
    expect(console.error).toHaveBeenCalledWith(error)
  })

  it.each([
    Object.assign(new Error('query timed out'), { code: 'ETIMEDOUT', syscall: 'read' }),
    Object.assign(new Error('unspecified timeout'), { code: 'ETIMEDOUT' }),
    Object.assign(new Error('unexpected login failure'), { code: 'ER_ACCESS_DENIED_ERROR' }),
    new Error('unexpected failure'),
  ])('keeps other failures generic (%s)', async (error) => {
    const response = await respondTo(error)

    expect(response.status).toBe(500)
    expect(await response.json()).toEqual({ error: 'Terjadi kesalahan pada server' })
  })

  it.each([
    [new HttpError('Data tidak ditemukan', 404), 404, 'Data tidak ditemukan'],
    [new HTTPException(400, { message: 'Internal detail' }), 400, 'Permintaan tidak valid'],
  ] as const)('preserves intentional HTTP errors (%s)', async (error, status, message) => {
    const response = await respondTo(error)

    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ error: message })
  })
})
