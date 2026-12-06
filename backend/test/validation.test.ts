import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { HttpError } from '#/helpers/http-error.ts'
import { idList, optionalInt, optionalString, parseOrFail, requiredInt, requiredString } from '#/helpers/validation.ts'

const schema = z.object({
  name: requiredString('Nama', 5),
  note: optionalString('Catatan', 3),
  months: requiredInt('Durasi', { min: 1, max: 12 }),
  page: optionalInt('Halaman', { min: 1 }),
  ids: idList('Fasilitas'),
})

function errorMessage(value: unknown): string {
  try {
    parseOrFail(schema, value)
  } catch (error) {
    expect(error).toBeInstanceOf(HttpError)
    expect((error as HttpError).status).toBe(422)
    return (error as HttpError).message
  }
  throw new Error('expected validation to fail')
}

describe('validation helpers', () => {
  it('parses and normalises valid input', () => {
    expect(parseOrFail(schema, { name: '  Budi ', note: '', months: 3, ids: [1, 2, 2] })).toEqual({
      name: 'Budi',
      note: null,
      months: 3,
      page: null,
      ids: [1, 2],
    })
  })

  it('treats missing and null optional fields as empty', () => {
    expect(parseOrFail(schema, { name: 'Budi', note: null, months: 1, page: null })).toEqual({
      name: 'Budi',
      note: null,
      months: 1,
      page: null,
      ids: [],
    })
  })

  it('reports Indonesian messages', () => {
    expect(errorMessage({ months: 1 })).toBe('Nama wajib diisi')
    expect(errorMessage({ name: 'Panjang sekali', months: 1 })).toBe('Nama maksimal 5 karakter')
    expect(errorMessage({ name: 'Budi', note: 'abcd', months: 1 })).toBe('Catatan maksimal 3 karakter')
    expect(errorMessage({ name: 'Budi' })).toBe('Durasi wajib diisi')
    expect(errorMessage({ name: 'Budi', months: 'tiga' })).toBe('Durasi harus berupa angka')
    expect(errorMessage({ name: 'Budi', months: 13 })).toBe('Durasi di luar batas yang diizinkan')
    expect(errorMessage({ name: 'Budi', months: 1.5 })).toBe('Durasi harus berupa angka')
    expect(errorMessage({ name: 'Budi', months: '3' })).toBe('Durasi harus berupa angka')
    expect(errorMessage({ name: '   ', months: 1 })).toBe('Nama wajib diisi')
    expect(errorMessage({ name: 42, months: 1 })).toBe('Nama harus berupa teks')
    expect(errorMessage({ name: 'Budi', months: 1, ids: ['1'] })).toBe('Fasilitas tidak valid')
  })

  it('counts characters, not UTF-16 units', () => {
    expect(parseOrFail(schema, { name: '😀😀😀😀😀', months: 1 }).name).toBe('😀😀😀😀😀')
  })
})
