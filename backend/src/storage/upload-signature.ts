import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '#/config/env.ts'

/**
 * Signs local (dev) upload targets, so the local receiver only accepts files
 * for keys the API handed out. Plays the role of the S3 presigned POST policy.
 */

export interface LocalUploadPolicy {
  key: string
  contentType: string
  maxBytes: number
  expiresAt: number
}

function policyText(policy: LocalUploadPolicy): string {
  return ['local-upload', policy.key, policy.contentType, policy.maxBytes, policy.expiresAt].join('|')
}

export function signUploadPolicy(policy: LocalUploadPolicy): string {
  return createHmac('sha256', env.JWT_SECRET).update(policyText(policy)).digest('hex')
}

export function isValidUploadSignature(policy: LocalUploadPolicy, signature: string): boolean {
  const expected = Buffer.from(signUploadPolicy(policy))
  const given = Buffer.from(signature)
  return expected.length === given.length && timingSafeEqual(expected, given)
}
