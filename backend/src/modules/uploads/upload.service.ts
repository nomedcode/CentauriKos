import { fail } from '#/helpers/http-error.ts'
import { createImageUploadTarget } from '#/storage/image-upload.ts'
import type { ImageUploadTarget } from '#/storage/image-upload.ts'
import { photoService } from '#/modules/photos/photo.service.ts'
import type { User } from '#/modules/users/user.types.ts'

export type UploadPurpose = 'avatar' | 'kos_photo'

export interface PresignInput {
  purpose: UploadPurpose
  kosId: number | null
  contentType: string
  size: number
}

/** Hands out an upload target for an avatar or a kos photo after checking permissions. */
async function presign(user: User, input: PresignInput): Promise<ImageUploadTarget> {
  if (input.purpose === 'avatar') {
    return createImageUploadTarget('avatars', input.contentType, input.size)
  }

  if (user.role !== 'owner') {
    fail('Anda tidak memiliki akses', 403)
  }
  if (!input.kosId) {
    fail('Kos tidak ditemukan', 404)
  }
  await photoService.assertCanAddPhoto(user.id, input.kosId)
  return createImageUploadTarget('properties', input.contentType, input.size)
}

export const uploadService = {
  presign,
}
