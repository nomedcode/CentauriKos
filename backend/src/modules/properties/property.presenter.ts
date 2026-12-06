import type { Facility } from '#/modules/facilities/facility.repository.ts'
import type { FavoriteKosRow, SearchRow } from './property.repository.ts'

/** A kos as shown on a card in search results and favorites. */
export interface KosCard {
  id: number
  name: string
  type: string
  address: string
  city: string
  district: string | null
  min_price: number
  available_units?: number
  cover: string | null
  rating: number | null
  review_count: number
  facilities: Pick<Facility, 'name' | 'icon'>[]
  is_favorite: boolean
}

function toRating(rating: string | null): number | null {
  return rating !== null ? Number(rating) : null
}

export function toSearchCard(row: SearchRow, facilities: Pick<Facility, 'name' | 'icon'>[]): KosCard {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    min_price: Number(row.min_price),
    available_units: Math.max(0, Number(row.available_units)),
    cover: row.cover,
    rating: toRating(row.rating),
    review_count: Number(row.review_count),
    facilities,
    is_favorite: Boolean(row.is_favorite),
  }
}

export function toFavoriteCard(row: FavoriteKosRow): KosCard {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    min_price: Number(row.min_price ?? 0),
    cover: row.cover,
    rating: toRating(row.rating),
    review_count: Number(row.review_count),
    facilities: [],
    is_favorite: true,
  }
}
