import { beforeEach, describe, expect, it, vi } from 'vitest'

const honoHandler = vi.fn()
const closePool = vi.fn()

vi.mock('hono/aws-lambda', () => ({ handle: () => honoHandler }))
vi.mock('#/db/pool.ts', () => ({ closePool, getPool: vi.fn() }))

const { handler } = await import('../src/lambda.ts')

const event = { rawPath: '/api/config' } as never
const context = {} as never

describe('lambda handler', () => {
  beforeEach(() => {
    honoHandler.mockReset()
    closePool.mockReset()
  })

  it('returns the app response and closes the pool so Aurora can pause', async () => {
    honoHandler.mockResolvedValue({ statusCode: 200 })

    await expect(handler(event, context)).resolves.toEqual({ statusCode: 200 })
    expect(closePool).toHaveBeenCalledTimes(1)
  })

  it('closes the pool even when the app throws', async () => {
    honoHandler.mockRejectedValue(new Error('boom'))

    await expect(handler(event, context)).rejects.toThrow('boom')
    expect(closePool).toHaveBeenCalledTimes(1)
  })
})
