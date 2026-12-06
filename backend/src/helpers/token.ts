import { sign, verify } from 'hono/jwt'
import { env } from '#/config/env.ts'
import type { Role } from '#/modules/users/user.types.ts'

const ALGORITHM = 'HS256'

export interface TokenPayload {
  sub: number
  role: Role
  iat: number
  exp: number
}

/** Creates a signed access token for a user. */
export function createToken(user: { id: number; role: Role }): Promise<string> {
  const issuedAt = Math.floor(Date.now() / 1000)
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    iat: issuedAt,
    exp: issuedAt + env.JWT_EXPIRES_DAYS * 24 * 60 * 60,
  }
  return sign({ ...payload }, env.JWT_SECRET, ALGORITHM)
}

/** Verifies a token and returns its payload, or null when it is invalid or expired. */
export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const payload = await verify(token, env.JWT_SECRET, ALGORITHM)
    if (typeof payload.sub !== 'number') {
      return null
    }
    return payload as unknown as TokenPayload
  } catch {
    return null
  }
}
