import { query } from '#/db/query.ts'

export interface Region {
  code: string
  name: string
}

export const regionRepository = {
  findProvinces(): Promise<Region[]> {
    return query<Region>('SELECT code, name FROM regions WHERE LENGTH(code) = 2 ORDER BY name')
  },

  /** Direct children of a region code, e.g. the cities of a province. */
  findChildren(parentCode: string, childCodeLength: number): Promise<Region[]> {
    return query<Region>('SELECT code, name FROM regions WHERE code LIKE ? AND LENGTH(code) = ? ORDER BY name', [
      `${parentCode}.%`,
      childCodeLength,
    ])
  },

  findByCodes(codes: string[]): Promise<Region[]> {
    return query<Region>('SELECT code, name FROM regions WHERE code IN (?)', [codes])
  },
}
