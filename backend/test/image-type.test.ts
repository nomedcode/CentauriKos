import { describe, expect, it } from 'vitest'
import { detectImageType } from '#/helpers/image-type.ts'

describe('detectImageType', () => {
  it('detects images from their first bytes', () => {
    expect(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg')
    expect(detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png')
    expect(detectImageType(new Uint8Array([...Buffer.from('RIFF'), 0, 0, 0, 0, ...Buffer.from('WEBP')]))).toBe('image/webp')
  })

  it('rejects anything else', () => {
    expect(detectImageType(Buffer.from('<?php echo 1;'))).toBeNull()
    expect(detectImageType(new Uint8Array())).toBeNull()
  })
})
