import { describe, expect, it } from 'vitest'
import { Hono } from 'hono'
import { pageRequest, readPage, toPage } from '#/helpers/pagination.ts'
import type { PageRequest } from '#/helpers/pagination.ts'

async function pageFor(queryString: string): Promise<PageRequest> {
  const app = new Hono()
  app.get('/', (c) => c.json(readPage(c, 20, 100)))
  const response = await app.request(`/${queryString}`)
  return (await response.json()) as PageRequest
}

describe('pagination helpers', () => {
  it('derives the offset from page and limit', () => {
    expect(pageRequest(3, 10)).toEqual({ page: 3, limit: 10, offset: 20 })
  })

  it('reads ?page and ?limit, clamping and falling back to defaults', async () => {
    expect(await pageFor('')).toEqual({ page: 1, limit: 20, offset: 0 })
    expect(await pageFor('?page=2&limit=5')).toEqual({ page: 2, limit: 5, offset: 5 })
    expect(await pageFor('?page=0&limit=1000')).toEqual({ page: 1, limit: 100, offset: 0 })
    expect(await pageFor('?page=-4&limit=0')).toEqual({ page: 1, limit: 1, offset: 0 })
    expect(await pageFor('?page=abc&limit=2.5')).toEqual({ page: 1, limit: 20, offset: 0 })
  })

  it('wraps items with totals', () => {
    expect(toPage(['a', 'b'], 41, pageRequest(1, 20))).toEqual({ items: ['a', 'b'], total: 41, page: 1, pages: 3 })
    expect(toPage([], 0, pageRequest(1, 20))).toEqual({ items: [], total: 0, page: 1, pages: 0 })
  })
})
