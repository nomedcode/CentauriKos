import { z } from 'zod'
import { validator } from 'hono/validator'
import { fail } from './http-error.ts'

/**
 * Request body validation with the same rules and Indonesian messages
 * as the original PHP helpers (str_in / int_in).
 */

const INTEGER_PATTERN = /^\s*[+-]?\d+\s*$/

/** Converts any scalar to a trimmed string. Objects, arrays and null become ''. */
function toTrimmedString(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim()
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim()
  }
  return ''
}

/** Counts characters the way PHP mb_strlen does (code points, not UTF-16 units). */
function characterLength(text: string): number {
  return [...text].length
}

function isMissing(value: unknown): boolean {
  return value === undefined || value === null || value === ''
}

/** A required string: trimmed, not empty, at most `max` characters. */
export function requiredString(label: string, max = 255) {
  return z.unknown().optional().transform((value, context): string => {
    const text = toTrimmedString(value)
    if (text === '') {
      context.addIssue({ code: 'custom', message: `${label} wajib diisi` })
      return z.NEVER
    }
    if (characterLength(text) > max) {
      context.addIssue({ code: 'custom', message: `${label} maksimal ${max} karakter` })
      return z.NEVER
    }
    return text
  })
}

/** An optional string: trimmed, empty becomes null, at most `max` characters. */
export function optionalString(label: string, max = 255) {
  return z.unknown().optional().transform((value, context): string | null => {
    const text = toTrimmedString(value)
    if (text === '') {
      return null
    }
    if (characterLength(text) > max) {
      context.addIssue({ code: 'custom', message: `${label} maksimal ${max} karakter` })
      return z.NEVER
    }
    return text
  })
}

interface IntegerRange {
  min?: number
  max?: number
}

function parseInteger(value: unknown, label: string, range: IntegerRange, context: z.RefinementCtx): number {
  const isInteger = (typeof value === 'number' && Number.isInteger(value)) || (typeof value === 'string' && INTEGER_PATTERN.test(value))
  if (!isInteger) {
    context.addIssue({ code: 'custom', message: `${label} harus berupa angka` })
    return z.NEVER
  }

  const number = Number(value)
  const belowMin = range.min !== undefined && number < range.min
  const aboveMax = range.max !== undefined && number > range.max
  if (belowMin || aboveMax) {
    context.addIssue({ code: 'custom', message: `${label} di luar batas yang diizinkan` })
    return z.NEVER
  }
  return number
}

/** A required integer (number or numeric string) within an optional range. */
export function requiredInt(label: string, range: IntegerRange = {}) {
  return z.unknown().optional().transform((value, context): number => {
    if (isMissing(value)) {
      context.addIssue({ code: 'custom', message: `${label} wajib diisi` })
      return z.NEVER
    }
    return parseInteger(value, label, range, context)
  })
}

/** An optional integer: missing or empty becomes null. */
export function optionalInt(label: string, range: IntegerRange = {}) {
  return z.unknown().optional().transform((value, context): number | null => {
    if (isMissing(value)) {
      return null
    }
    return parseInteger(value, label, range, context)
  })
}

/** A list of positive, unique integer ids. Invalid entries are dropped (like PHP intval + array_filter). */
export function idList() {
  return z.unknown().optional().transform((value): number[] => {
    const items = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]
    const ids = items.map((item) => Number.parseInt(String(item), 10)).filter((id) => Number.isInteger(id) && id > 0)
    return [...new Set(ids)]
  })
}

/** Validates a parsed value and stops the request with a 422 on the first problem. */
export function parseOrFail<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value)
  if (!result.success) {
    fail(result.error.issues[0]?.message ?? 'Data tidak valid', 422)
  }
  return result.data
}

/**
 * Hono middleware that validates the JSON body. Use `c.req.valid('json')` in the handler.
 * A missing or non-JSON body is treated as `{}`, so required fields report "wajib diisi".
 */
export function validateJson<Schema extends z.ZodType>(schema: Schema) {
  return validator('json', (value) => parseOrFail(schema, value ?? {}))
}
