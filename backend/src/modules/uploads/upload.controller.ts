import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { optionalInt, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { uploadService } from './upload.service.ts'

const presignSchema = z.object({
  purpose: z.enum(['avatar', 'kos_photo'], { error: 'Jenis unggahan tidak valid' }),
  kos_id: optionalInt('kos_id', { min: 1 }),
  content_type: requiredString('Format foto', 100),
  size: requiredInt('Ukuran foto', { min: 1 }),
})

export const presign = factory.createHandlers(validateJson(presignSchema), async (c) => {
  const input = c.req.valid('json')
  const target = await uploadService.presign(currentUser(c), {
    purpose: input.purpose,
    kosId: input.kos_id,
    contentType: input.content_type,
    size: input.size,
  })
  return c.json(target)
})
