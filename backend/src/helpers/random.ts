import { randomBytes, randomInt } from 'node:crypto'

/** Random lowercase hex string, `bytes * 2` characters long. */
export function randomHex(bytes = 8): string {
  return randomBytes(bytes).toString('hex')
}

/** Random string of decimal digits with a fixed length (may start with 0). */
export function randomDigits(length: number): string {
  let digits = ''
  for (let index = 0; index < length; index++) {
    digits += String(randomInt(0, 10))
  }
  return digits
}
