export type ImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp'

/** File extension used when storing each allowed image type. */
export const IMAGE_EXTENSIONS: Record<ImageMimeType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

/** Number of leading bytes needed by detectImageType(). */
export const IMAGE_SIGNATURE_BYTES = 12

export function isAllowedImageType(type: string): type is ImageMimeType {
  return Object.hasOwn(IMAGE_EXTENSIONS, type)
}

/** Detects JPG / PNG / WEBP from the first bytes of a file, or returns null. */
export function detectImageType(bytes: Uint8Array): ImageMimeType | null {
  const startsWith = (signature: number[], offset = 0) => signature.every((byte, index) => bytes[offset + index] === byte)

  if (startsWith([0xff, 0xd8, 0xff])) {
    return 'image/jpeg'
  }
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png'
  }
  // "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) {
    return 'image/webp'
  }
  return null
}
