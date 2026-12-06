import { describe, expect, it } from 'vitest'
import { createToken, verifyToken } from '#/helpers/token.ts'

describe('access tokens', () => {
  it('round-trips the user id and role', async () => {
    const token = await createToken({ id: 42, role: 'owner' })
    const payload = await verifyToken(token)
    expect(payload?.sub).toBe(42)
    expect(payload?.role).toBe('owner')
    expect(payload!.exp - payload!.iat).toBe(7 * 24 * 60 * 60)
  })

  it('rejects tampered tokens', async () => {
    const token = await createToken({ id: 42, role: 'owner' })
    const [header, , signature] = token.split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ sub: 1, role: 'admin', iat: 0, exp: 9999999999 })).toString('base64url')
    expect(await verifyToken(`${header}.${forgedPayload}.${signature}`)).toBeNull()
    expect(await verifyToken('not-a-token')).toBeNull()
  })
})
