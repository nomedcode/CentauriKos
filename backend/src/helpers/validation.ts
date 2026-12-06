import { z } from 'zod'
import { validator } from 'hono/validator'
import { fail } from './http-error.ts'

/**
 * Request body validation with Indonesian messages.
 * Request bodies are JSON: text fields must be strings and numeric fields must be numbers.
 */

interface IntegerRange {
  min?: number
  max?: number
}

/** Counts characters as code points (an emoji is one character, not two UTF-16 units). */
function characterLength(text: string): number {
  return [...text].length
}

/** Message for a value of the wrong type: "wajib diisi" when it is missing, otherwise `wrongTypeMessage`. */
function typeError(label: string, wrongTypeMessage: string) {
  return (issue: { input?: unknown }): string => {
    const isMissing = issue.input === undefined || issue.input === null
    return isMissing ? `${label} wajib diisi` : `${label} ${wrongTypeMessage}`
  }
}

function hasMaxLength(max: number) {
  return (text: string): boolean => characterLength(text) <= max
}

/** A required string: trimmed, not empty, at most `max` characters. */
export function requiredString(label: string, max = 255) {
  return z
    .string({ error: typeError(label, 'harus berupa teks') })
    .trim()
    .min(1, `${label} wajib diisi`)
    .refine(hasMaxLength(max), `${label} maksimal ${max} karakter`)
}

/** An optional string: trimmed, at most `max` characters. Missing or empty becomes null. */
export function optionalString(label: string, max = 255) {
  return z
    .string({ error: `${label} harus berupa teks` })
    .trim()
    .refine(hasMaxLength(max), `${label} maksimal ${max} karakter`)
    .nullish()
    .transform((text) => text || null)
}

/** A required integer within an optional range. */
export function requiredInt(label: string, range: IntegerRange = {}) {
  const outOfRange = `${label} di luar batas yang diizinkan`

  let schema = z.int({ error: typeError(label, 'harus berupa angka') })
  if (range.min !== undefined) {
    schema = schema.min(range.min, outOfRange)
  }
  if (range.max !== undefined) {
    schema = schema.max(range.max, outOfRange)
  }
  return schema
}

/** An optional integer within an optional range. Missing becomes null. */
export function optionalInt(label: string, range: IntegerRange = {}) {
  return requiredInt(label, range)
    .nullish()
    .transform((value) => value ?? null)
}

/** A list of positive integer ids. Missing becomes an empty list; duplicates are removed. */
export function idList(label: string) {
  const invalid = `${label} tidak valid`
  return z
    .array(z.int({ error: invalid }).positive(invalid), { error: invalid })
    .default([])
    .transform((ids) => [...new Set(ids)])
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
