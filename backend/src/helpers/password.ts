import bcrypt from 'bcryptjs'

const BCRYPT_COST = 10

/** Hashes a password with bcrypt. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST)
}

/**
 * Checks a password against a bcrypt hash.
 * Hashes created by PHP use the `$2y$` prefix, which is the same algorithm as `$2b$`.
 */
export function verifyPassword(password: string, hash: string): Promise<boolean> {
  const normalizedHash = hash.startsWith('$2y$') ? '$2b$' + hash.slice(4) : hash
  return bcrypt.compare(password, normalizedHash)
}
