import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { detectImageType } from '../src/helpers/image-type.ts'
import { placeholderPng } from '../src/scripts/demo-png.ts'

describe('placeholderPng', () => {
  it('produces a PNG that passes the upload image check', () => {
    expect(detectImageType(placeholderPng(1, 64, 48))).toBe('image/png')
  })

  it('writes the requested size and decodable pixel rows', () => {
    const png = Buffer.from(placeholderPng(7, 64, 48))
    expect(png.readUInt32BE(16)).toBe(64)
    expect(png.readUInt32BE(20)).toBe(48)

    const idatLength = png.readUInt32BE(33)
    expect(png.toString('ascii', 37, 41)).toBe('IDAT')
    const pixels = inflateSync(png.subarray(41, 41 + idatLength))
    expect(pixels.length).toBe(48 * (1 + 64 * 3))
  })

  it('is deterministic per seed and differs between seeds', () => {
    expect(placeholderPng(3, 32, 32)).toEqual(placeholderPng(3, 32, 32))
    expect(placeholderPng(3, 32, 32)).not.toEqual(placeholderPng(4, 32, 32))
  })
})
