import { Hono } from 'hono'
import { fail } from '#/helpers/http-error.ts'
import { getStorage } from '#/storage/storage.ts'
import { isValidUploadSignature } from '#/storage/upload-signature.ts'
import type { LocalUploadPolicy } from '#/storage/upload-signature.ts'

/**
 * Development-only stand-in for an S3 presigned POST (mounted by src/server.ts when
 * STORAGE_DRIVER=local). Accepts the form fields from LocalStorage.createUploadTarget plus `file`.
 */
export const localUploadRoutes = new Hono()

localUploadRoutes.post('/', async (c) => {
  const form = await c.req.parseBody()
  const file = form.file

  const policy: LocalUploadPolicy = {
    key: String(form.key ?? ''),
    contentType: String(form['Content-Type'] ?? ''),
    maxBytes: Number(form['x-max-bytes'] ?? 0),
    expiresAt: Number(form['x-expires'] ?? 0),
  }

  if (!isValidUploadSignature(policy, String(form['x-signature'] ?? ''))) {
    fail('Permintaan tidak valid', 403)
  }
  if (policy.expiresAt < Date.now() / 1000) {
    fail('Waktu unggah habis, coba lagi', 403)
  }
  if (!(file instanceof File) || file.size < 1) {
    fail('Gagal mengunggah file', 422)
  }
  if (file.size > policy.maxBytes) {
    fail('Ukuran foto maksimal 5MB', 422)
  }

  await getStorage().put(policy.key, new Uint8Array(await file.arrayBuffer()), policy.contentType)
  return c.body(null, 204)
})
