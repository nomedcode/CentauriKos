import { z } from 'zod'
import { requiredString } from '#/helpers/validation.ts'

/** Passwords are not trimmed; non-strings count as empty. */
const rawPassword = z.unknown().optional().transform((value) => (typeof value === 'string' ? value : ''))

export const loginSchema = z.object({
  email: requiredString('Email', 190),
  password: rawPassword,
})

export const registerSchema = z.object({
  role: requiredString('Peran', 10),
  name: requiredString('Nama', 120),
  email: requiredString('Email', 190),
  phone: requiredString('No. HP', 30),
  password: rawPassword,
})

export const profileSchema = z.object({
  name: requiredString('Nama', 120),
  phone: requiredString('No. HP', 30),
  current_password: rawPassword,
  new_password: rawPassword,
})

export const avatarSchema = z.object({
  key: requiredString('Foto', 255),
})

export const bankAccountSchema = z.object({
  bank_name: requiredString('Nama bank', 80),
  bank_account_no: requiredString('No. rekening', 40),
  bank_account_name: requiredString('Nama pemilik rekening', 120),
})
