import type { Context } from 'hono'
import { queryInt } from './request.ts'

/** Which page of a list to load. `offset` is derived from `page` and `limit`. */
export interface PageRequest {
  page: number
  limit: number
  offset: number
}

/** One page of a list, the response shape of every paged endpoint. */
export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

/** Builds a page request, clamping `page` to at least 1 and `limit` to 1..maxLimit. */
export function pageRequest(page: number, limit: number, maxLimit = limit): PageRequest {
  const safePage = Math.max(1, page)
  const safeLimit = Math.min(maxLimit, Math.max(1, limit))
  return { page: safePage, limit: safeLimit, offset: (safePage - 1) * safeLimit }
}

/** Reads `?page` and `?limit` leniently (invalid values fall back to the defaults). */
export function readPage(c: Context, defaultLimit = 20, maxLimit = 100): PageRequest {
  return pageRequest(queryInt(c, 'page', 1), queryInt(c, 'limit', defaultLimit), maxLimit)
}

/** Wraps one page of rows with the totals. */
export function toPage<T>(items: T[], total: number, request: PageRequest): Paged<T> {
  return {
    items,
    total,
    page: request.page,
    pages: Math.ceil(total / request.limit),
  }
}
