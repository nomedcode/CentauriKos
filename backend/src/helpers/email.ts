const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Basic email format check (same intent as PHP FILTER_VALIDATE_EMAIL). */
export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email)
}
