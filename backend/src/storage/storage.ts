import { env } from '#/config/env.ts'
import { LocalStorage } from './local-storage.ts'
import { S3Storage } from './s3-storage.ts'

/** Where the browser should POST a file: a URL plus form fields to send before the file. */
export interface UploadTarget {
  url: string
  fields: Record<string, string>
}

/**
 * File storage for uploaded images.
 * Keys look like "uploads/properties/<random>.jpg" and are served publicly at "/<key>".
 */
export interface Storage {
  /** Creates a short-lived target the browser can upload one file to. */
  createUploadTarget(key: string, contentType: string, maxBytes: number): Promise<UploadTarget>
  /** Reads the first `length` bytes of a file, or returns null if it does not exist. */
  readStart(key: string, length: number): Promise<Uint8Array | null>
  /** Writes a file directly (used by seed scripts). */
  put(key: string, body: Uint8Array, contentType: string): Promise<void>
  /** Deletes a file; missing files are ignored. */
  delete(key: string): Promise<void>
}

let storage: Storage | null = null

export function getStorage(): Storage {
  if (!storage) {
    storage = env.STORAGE_DRIVER === 's3' ? new S3Storage(env.S3_BUCKET!, env.AWS_REGION) : new LocalStorage(env.UPLOADS_DIR)
  }
  return storage
}

/** Public path stored in the database for a storage key: "uploads/a.jpg" → "/uploads/a.jpg". */
export function keyToPublicPath(key: string): string {
  return '/' + key
}

/** Storage key for a public path, or null when the path is not an upload. */
export function publicPathToKey(path: string): string | null {
  if (!path.startsWith('/uploads/') || path.includes('..')) {
    return null
  }
  return path.slice(1)
}

/** Deletes the file behind a public "/uploads/..." path. Errors are logged, not thrown. */
export async function deleteUploadedFile(path: string | null): Promise<void> {
  const key = path ? publicPathToKey(path) : null
  if (!key) {
    return
  }
  try {
    await getStorage().delete(key)
  } catch (error) {
    console.error('Failed to delete upload', key, error)
  }
}
