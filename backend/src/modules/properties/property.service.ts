import { transaction } from '#/db/query.ts'
import { fail } from '#/helpers/http-error.ts'
import { deleteUploadedFile } from '#/storage/storage.ts'
import { facilityRepository } from '#/modules/facilities/facility.repository.ts'
import type { Facility } from '#/modules/facilities/facility.repository.ts'
import { favoriteRepository } from '#/modules/favorites/favorite.repository.ts'
import { photoRepository } from '#/modules/photos/photo.repository.ts'
import { regionService } from '#/modules/regions/region.service.ts'
import { reviewRepository } from '#/modules/reviews/review.repository.ts'
import { roomRepository } from '#/modules/rooms/room.repository.ts'
import { roomService } from '#/modules/rooms/room.service.ts'
import type { User } from '#/modules/users/user.types.ts'
import { toSearchCard } from './property.presenter.ts'
import { propertyRepository } from './property.repository.ts'
import type { SearchFilters } from './property.repository.ts'
import type { KosStatus, KosType } from './property.types.ts'

const POSTAL_CODE_PATTERN = /^\d{5}$/
const OWNER_STATUSES: KosStatus[] = ['active', 'inactive']

export interface SearchPage {
  page: number
  limit: number
}

export interface SaveKosInput {
  id: number | null
  name: string
  type: string
  status: string | null
  regionCode: string | null
  postalCode: string | null
  address: string
  description: string | null
  rules: string | null
  facilityIds: number[]
}

async function search(filters: SearchFilters, { page, limit }: SearchPage) {
  const total = await propertyRepository.countSearch(filters)
  const rows = await propertyRepository.search(filters, limit, (page - 1) * limit)

  const facilitiesByKos = new Map<number, Pick<Facility, 'name' | 'icon'>[]>()
  for (const facility of await facilityRepository.findForKosList(rows.map((row) => row.id))) {
    const list = facilitiesByKos.get(facility.kos_id) ?? []
    list.push({ name: facility.name, icon: facility.icon })
    facilitiesByKos.set(facility.kos_id, list)
  }

  return {
    items: rows.map((row) => toSearchCard(row, facilitiesByKos.get(row.id) ?? [])),
    total,
    page,
    pages: Math.ceil(total / limit),
  }
}

/**
 * Full kos page. Hidden kos (inactive, suspended, owner deactivated)
 * are only visible to their owner and admins.
 */
async function getDetail(id: number, viewer: User | null) {
  const kos = await propertyRepository.findWithOwner(id)
  const isOwner = kos !== null && viewer !== null && kos.owner_id === viewer.id
  const isAdmin = viewer?.role === 'admin'
  const isPublic = kos !== null && kos.status === 'active' && Boolean(kos.owner_active)
  if (!kos || (!isOwner && !isAdmin && !isPublic)) {
    fail('Kos tidak ditemukan', 404)
  }

  const rooms = []
  for (const room of await roomRepository.findForKos(id)) {
    rooms.push({
      id: room.id,
      name: room.name,
      size: room.size,
      description: room.description,
      price_monthly: room.price_monthly,
      total_units: room.total_units,
      available_units: await roomService.availableUnits(room),
    })
  }

  const reviews = await reviewRepository.findForKos(id)
  const ratingSum = reviews.reduce((sum, review) => sum + review.rating, 0)

  return {
    id: kos.id,
    owner_id: kos.owner_id,
    owner_name: kos.owner_name,
    owner_avatar: kos.owner_avatar,
    owner_since: kos.owner_since,
    name: kos.name,
    type: kos.type,
    description: kos.description,
    rules: kos.rules,
    address: kos.address,
    province: kos.province,
    city: kos.city,
    district: kos.district,
    village: kos.village,
    postal_code: kos.postal_code,
    region_code: kos.region_code,
    status: kos.status,
    photos: await photoRepository.findForKos(id),
    facilities: await facilityRepository.findForKos(id),
    rooms,
    reviews,
    rating: reviews.length > 0 ? Math.round((ratingSum / reviews.length) * 10) / 10 : null,
    review_count: reviews.length,
    is_favorite: viewer ? await favoriteRepository.exists(viewer.id, id) : false,
  }
}

async function listCities() {
  const cities = await propertyRepository.findCities()
  return cities.map((city) => ({
    city: city.city,
    count: Number(city.count),
    min_price: Number(city.min_price),
    cover: city.cover,
  }))
}

async function listForOwner(ownerId: number) {
  const items = await propertyRepository.findAllForOwner(ownerId)
  return items.map((item) => ({ ...item, min_price: Number(item.min_price ?? 0) }))
}

/** Creates (when `input.id` is null) or updates an owner's kos. Returns the kos id. */
async function save(ownerId: number, input: SaveKosInput): Promise<number> {
  const type = input.type as KosType
  if (!['putra', 'putri', 'campur'].includes(type)) {
    fail('Tipe kos tidak valid', 422)
  }
  const status = (input.status ?? 'active') as KosStatus
  if (!OWNER_STATUSES.includes(status)) {
    fail('Status tidak valid', 422)
  }
  const region = await regionService.resolvePath(input.regionCode)
  if (!region) {
    fail('Pilih provinsi, kota/kabupaten, kecamatan, dan kelurahan/desa', 422)
  }
  if (input.postalCode !== null && !POSTAL_CODE_PATTERN.test(input.postalCode)) {
    fail('Kode pos harus 5 digit angka', 422)
  }

  const fields = {
    name: input.name,
    type,
    description: input.description,
    rules: input.rules,
    address: input.address,
    ...region,
    postalCode: input.postalCode,
    regionCode: input.regionCode!,
  }

  return transaction(async () => {
    let kosId = input.id
    if (kosId) {
      const existing = await propertyRepository.findOwned(kosId, ownerId)
      if (!existing) {
        fail('Kos tidak ditemukan', 404)
      }
      // A suspended kos stays suspended until an admin re-activates it.
      const newStatus = existing.status === 'suspended' ? 'suspended' : status
      await propertyRepository.update(kosId, fields, newStatus)
    } else {
      kosId = await propertyRepository.create(ownerId, fields, status)
    }

    await facilityRepository.replaceForKos(kosId, input.facilityIds)
    return kosId
  })
}

async function remove(ownerId: number, kosId: number): Promise<void> {
  if (!(await propertyRepository.isOwnedBy(kosId, ownerId))) {
    fail('Kos tidak ditemukan', 404)
  }
  if (await propertyRepository.hasBookings(kosId)) {
    fail('Kos yang sudah memiliki riwayat booking tidak dapat dihapus. Nonaktifkan saja.', 409)
  }

  const photoPaths = await photoRepository.findPathsForKos(kosId)
  await propertyRepository.delete(kosId)
  for (const path of photoPaths) {
    await deleteUploadedFile(path)
  }
}

async function setStatusByAdmin(kosId: number, status: string): Promise<void> {
  if (status !== 'active' && status !== 'suspended') {
    fail('Status tidak valid', 422)
  }
  await propertyRepository.updateStatus(kosId, status)
}

export const propertyService = {
  search,
  getDetail,
  listCities,
  listForOwner,
  save,
  remove,
  listForAdmin: (search: string) => propertyRepository.findAllForAdmin(search),
  setStatusByAdmin,
}
