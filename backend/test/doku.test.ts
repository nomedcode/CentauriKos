import { createHash, createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { transactionSignature } from '#/modules/payments/doku.client.ts'

describe('DOKU transaction signature', () => {
  it('signs METHOD:path:token:sha256(body):timestamp with HMAC-SHA512', () => {
    const body = '{"a":1}'
    const expectedPayload = `POST:/path:token:${createHash('sha256').update(body).digest('hex')}:2026-01-01T00:00:00+00:00`
    const expected = createHmac('sha512', 'secret').update(expectedPayload).digest('base64')
    expect(transactionSignature('/path', 'token', body, '2026-01-01T00:00:00+00:00', 'secret')).toBe(expected)
  })
})
