import { transaction } from '#/db/query.ts'
import { fail } from '#/helpers/http-error.ts'
import { claimUploadedImage } from '#/storage/image-upload.ts'
import { deleteUploadedFile } from '#/storage/storage.ts'
import { propertyRepository } from '#/modules/properties/property.repository.ts'
import { photoRepository } from './photo.repository.ts'

const MAX_PHOTOS_PER_KOS = 15

/** Checks that the owner may add another photo to this kos. */
async function assertCanAddPhoto(ownerId: number, kosId: number): Promise<void> {
  if (!(await propertyRepository.isOwnedBy(kosId, ownerId))) {
    fail('Kos tidak ditemukan', 404)
  }
  if ((await photoRepository.countForKos(kosId)) >= MAX_PHOTOS_PER_KOS) {
    fail(`Maksimal ${MAX_PHOTOS_PER_KOS} foto per kos`, 422)
  }
}

/** Attaches an uploaded image (see /api/uploads/presign) to a kos as its last photo. */
async function add(ownerId: number, kosId: number, uploadKey: string): Promise<{ id: number; path: string }> {
  await assertCanAddPhoto(ownerId, kosId)

  const path = await claimUploadedImage(uploadKey, 'properties')
  if (await photoRepository.pathInUse(path)) {
    fail('Gagal mengunggah file', 422)
  }

  const sortOrder = await photoRepository.nextSortOrder(kosId)
  const id = await photoRepository.create(kosId, path, sortOrder)
  return { id, path }
}

async function remove(ownerId: number, photoId: number): Promise<void> {
  const photo = await photoRepository.findOwned(photoId, ownerId)
  if (!photo) {
    fail('Foto tidak ditemukan', 404)
  }
  await photoRepository.delete(photo.id)
  await deleteUploadedFile(photo.path)
}

/** Saves a new photo order. `photoIds[0]` becomes the cover. */
async function reorder(ownerId: number, kosId: number, photoIds: number[]): Promise<void> {
  if (!(await propertyRepository.isOwnedBy(kosId, ownerId))) {
    fail('Kos tidak ditemukan', 404)
  }
  await transaction(async () => {
    for (const [index, photoId] of photoIds.entries()) {
      await photoRepository.updateSortOrder(photoId, kosId, index)
    }
  })
}

export const photoService = {
  assertCanAddPhoto,
  add,
  remove,
  reorder,
}
