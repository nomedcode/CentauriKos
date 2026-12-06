import { fail } from '#/helpers/http-error.ts'
import { detectImageType, IMAGE_EXTENSIONS, IMAGE_SIGNATURE_BYTES, isAllowedImageType, MAX_IMAGE_BYTES } from '#/helpers/image-type.ts'
import { randomHex } from '#/helpers/random.ts'
import { getStorage, keyToPublicPath } from './storage.ts'
import type { UploadTarget } from './storage.ts'

/**
 * Image uploads happen in two steps:
 * 1. createImageUploadTarget(): the API hands out a key + upload target, the browser uploads the file there.
 * 2. claimUploadedImage(): the API checks the uploaded file and returns its public path to save.
 */

export type ImageFolder = 'avatars' | 'properties'

const UPLOADED_KEY_PATTERN = /^uploads\/(avatars|properties)\/[a-f0-9]{32}\.(jpg|png|webp)$/

export interface ImageUploadTarget extends UploadTarget {
  key: string
}

export async function createImageUploadTarget(folder: ImageFolder, contentType: string, size: number): Promise<ImageUploadTarget> {
  if (!isAllowedImageType(contentType)) {
    fail('Format foto harus JPG, PNG, atau WEBP', 422)
  }
  if (size > MAX_IMAGE_BYTES) {
    fail('Ukuran foto maksimal 5MB', 422)
  }

  const key = `uploads/${folder}/${randomHex(16)}.${IMAGE_EXTENSIONS[contentType]}`
  const target = await getStorage().createUploadTarget(key, contentType, MAX_IMAGE_BYTES)
  return { key, ...target }
}

/**
 * Verifies that `key` was uploaded to the expected folder and really is a JPG/PNG/WEBP
 * image (by its first bytes). Returns the public path, e.g. "/uploads/avatars/<hex>.jpg".
 */
export async function claimUploadedImage(key: string, folder: ImageFolder): Promise<string> {
  const match = UPLOADED_KEY_PATTERN.exec(key)
  if (!match || match[1] !== folder) {
    fail('Gagal mengunggah file', 422)
  }

  const storage = getStorage()
  const firstBytes = await storage.readStart(key, IMAGE_SIGNATURE_BYTES)
  if (!firstBytes || firstBytes.length === 0) {
    fail('Gagal mengunggah file', 422)
  }

  const detectedType = detectImageType(firstBytes)
  if (!detectedType || IMAGE_EXTENSIONS[detectedType] !== match[2]) {
    await storage.delete(key)
    fail('Format foto harus JPG, PNG, atau WEBP', 422)
  }

  return keyToPublicPath(key)
}
