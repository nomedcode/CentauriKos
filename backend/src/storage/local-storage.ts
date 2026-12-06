import { mkdir, open, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import type { Storage, UploadTarget } from './storage.ts'
import { signUploadPolicy } from './upload-signature.ts'

/** URL of the dev-only upload receiver mounted by src/server.ts. */
export const LOCAL_UPLOAD_URL = '/api/uploads/local'

const UPLOAD_TARGET_TTL_SECONDS = 10 * 60

/**
 * Stores files on the local disk (development). A key "uploads/avatars/a.jpg"
 * is saved as "<rootDir>/avatars/a.jpg" and served by the dev server at "/uploads/avatars/a.jpg".
 */
export class LocalStorage implements Storage {
  private readonly rootDir: string

  constructor(rootDir: string) {
    this.rootDir = resolve(rootDir)
  }

  /** Absolute file path for a key; refuses keys that would escape the root folder. */
  filePath(key: string): string {
    const relative = key.replace(/^uploads\//, '')
    const path = resolve(join(this.rootDir, relative))
    if (!path.startsWith(this.rootDir + sep)) {
      throw new Error(`Invalid storage key: ${key}`)
    }
    return path
  }

  async createUploadTarget(key: string, contentType: string, maxBytes: number): Promise<UploadTarget> {
    const expiresAt = Math.floor(Date.now() / 1000) + UPLOAD_TARGET_TTL_SECONDS
    const signature = signUploadPolicy({ key, contentType, maxBytes, expiresAt })
    return {
      url: LOCAL_UPLOAD_URL,
      fields: {
        key,
        'Content-Type': contentType,
        'x-max-bytes': String(maxBytes),
        'x-expires': String(expiresAt),
        'x-signature': signature,
      },
    }
  }

  async readStart(key: string, length: number): Promise<Uint8Array | null> {
    try {
      const file = await open(this.filePath(key), 'r')
      try {
        const buffer = Buffer.alloc(length)
        const { bytesRead } = await file.read(buffer, 0, length, 0)
        return buffer.subarray(0, bytesRead)
      } finally {
        await file.close()
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return null
      }
      throw error
    }
  }

  async put(key: string, body: Uint8Array): Promise<void> {
    const path = this.filePath(key)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, body)
  }

  async delete(key: string): Promise<void> {
    await rm(this.filePath(key), { force: true })
  }
}
