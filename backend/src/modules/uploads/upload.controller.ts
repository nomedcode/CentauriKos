import { z } from 'zod'
import { factory } from '#/helpers/factory.ts'
import { optionalInt, requiredInt, requiredString, validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { uploadService } from './upload.service.ts'

const presignSchema = z.object({
  purpose: z.enum(['avatar', 'kos_photo'], { error: 'Jenis unggahan tidak valid' }),
  kosId: optionalInt('kosId', { min: 1 }),
  contentType: requiredString('Format foto', 100),
  size: requiredInt('Ukuran foto', { min: 1 }),
})

export const presign = factory.createHandlers(validateJson(presignSchema), async (c) => {
  const input = c.req.valid('json')
  const target = await uploadService.presign(currentUser(c), {
    purpose: input.purpose,
    kosId: input.kosId,
    contentType: input.contentType,
    size: input.size,
  })
  return c.json(target)
})
