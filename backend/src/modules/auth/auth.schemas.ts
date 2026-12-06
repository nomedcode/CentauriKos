import { z } from 'zod'
import { requiredString } from '#/helpers/validation.ts'

/** Passwords are not trimmed. Missing counts as empty; the service decides whether that is allowed. */
const rawPassword = z.string({ error: 'Password harus berupa teks' }).default('')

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
  currentPassword: rawPassword,
  newPassword: rawPassword,
})

export const avatarSchema = z.object({
  key: requiredString('Foto', 255),
})

export const bankAccountSchema = z.object({
  bankName: requiredString('Nama bank', 80),
  bankAccountNo: requiredString('No. rekening', 40),
  bankAccountName: requiredString('Nama pemilik rekening', 120),
})
