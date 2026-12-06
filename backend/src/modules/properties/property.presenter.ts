import type { Facility } from '#/modules/facilities/facility.repository.ts'
import type { FavoriteKos, KosSearchResult } from './property.repository.ts'

/** A kos as shown on a card in search results and favorites. */
export interface KosCard {
  id: number
  name: string
  type: string
  address: string
  city: string
  district: string | null
  minPrice: number
  availableUnits?: number
  cover: string | null
  rating: number | null
  reviewCount: number
  facilities: Pick<Facility, 'name' | 'icon'>[]
  isFavorite: boolean
}

function toRating(rating: string | null): number | null {
  return rating !== null ? Number(rating) : null
}

export function toSearchCard(row: KosSearchResult, facilities: Pick<Facility, 'name' | 'icon'>[]): KosCard {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    minPrice: Number(row.minPrice),
    availableUnits: Math.max(0, Number(row.availableUnits)),
    cover: row.cover,
    rating: toRating(row.rating),
    reviewCount: Number(row.reviewCount),
    facilities,
    isFavorite: Boolean(row.isFavorite),
  }
}

export function toFavoriteCard(row: FavoriteKos): KosCard {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    address: row.address,
    city: row.city,
    district: row.district,
    minPrice: Number(row.minPrice ?? 0),
    cover: row.cover,
    rating: toRating(row.rating),
    reviewCount: Number(row.reviewCount),
    facilities: [],
    isFavorite: true,
  }
}
