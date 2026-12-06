import { fail } from '#/helpers/http-error.ts'
import { toPage } from '#/helpers/pagination.ts'
import type { PageRequest } from '#/helpers/pagination.ts'
import { toFavoriteCard } from '#/modules/properties/property.presenter.ts'
import { propertyRepository } from '#/modules/properties/property.repository.ts'
import { favoriteRepository } from './favorite.repository.ts'

async function list(userId: number, page: PageRequest) {
  const total = await propertyRepository.countFavoritesOf(userId)
  const rows = await propertyRepository.findFavoritesOf(userId, page)
  return toPage(rows.map(toFavoriteCard), total, page)
}

/** Adds or removes a kos from the user's favorites. Returns the new state. */
async function toggle(userId: number, kosId: number): Promise<boolean> {
  if (!(await propertyRepository.isActive(kosId))) {
    fail('Kos tidak ditemukan', 404)
  }
  if (await favoriteRepository.exists(userId, kosId)) {
    await favoriteRepository.remove(userId, kosId)
    return false
  }
  await favoriteRepository.add(userId, kosId)
  return true
}

export const favoriteService = {
  list,
  toggle,
}
