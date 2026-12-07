import { crc32, deflateSync } from 'node:zlib'
import { SeededRandom } from './seeded-random.ts'

/**
 * A soft two-colour placeholder "photo" as PNG bytes, so a fresh install has kos photos
 * without committing image files. The same seed always gives the same image.
 */
export function placeholderPng(seed: number, width = 800, height = 600): Uint8Array {
  const random = new SeededRandom(seed)
  const top = [random.int(150, 235), random.int(150, 235), random.int(150, 235)]
  const bottom = [random.int(60, 140), random.int(60, 140), random.int(60, 140)]
  const horizon = Math.floor(height * (0.55 + random.next() * 0.2))

  const rows = Buffer.alloc(height * (1 + width * 3))
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 3)
    rows[rowStart] = 0 // filter: none
    for (let x = 0; x < width; x++) {
      const shade = y < horizon ? 1 - (y / horizon) * 0.25 - (x / width) * 0.1 : 0.85 - ((y - horizon) / (height - horizon)) * 0.2
      const base = y < horizon ? top : bottom
      for (let channel = 0; channel < 3; channel++) {
        rows[rowStart + 1 + x * 3 + channel] = Math.round(base[channel] * shade)
      }
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([8, 2, 0, 0, 0], 8) // 8-bit, RGB, deflate, no filter method, no interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(typeAndData))
  return Buffer.concat([length, typeAndData, crc])
}
