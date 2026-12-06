import type { Context } from 'hono'

/** Reads a trimmed query string value ('' when missing). */
export function queryString(c: Context, key: string): string {
  return (c.req.query(key) ?? '').trim()
}

/** Reads an integer query value, or `fallback` when missing or not an integer. */
export function queryInt(c: Context, key: string, fallback = 0): number {
  const value = queryString(c, key)
  return /^[+-]?\d+$/.test(value) ? Number(value) : fallback
}
