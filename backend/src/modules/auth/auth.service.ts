import { isValidEmail } from '#/helpers/email.ts'
import { fail } from '#/helpers/http-error.ts'
import { hashPassword, verifyPassword } from '#/helpers/password.ts'
import { createToken } from '#/helpers/token.ts'
import { claimUploadedImage } from '#/storage/image-upload.ts'
import { deleteUploadedFile } from '#/storage/storage.ts'
import { toPublicUser } from '#/modules/users/user.presenter.ts'
import { userRepository } from '#/modules/users/user.repository.ts'
import type { BankAccount } from '#/modules/users/user.repository.ts'
import type { PublicUser, User } from '#/modules/users/user.types.ts'

const MIN_PASSWORD_LENGTH = 8
const SELF_REGISTER_ROLES = ['owner', 'seeker'] as const

export interface AuthResult {
  user: PublicUser
  token: string
}

export interface RegisterInput {
  role: string
  name: string
  email: string
  phone: string
  password: string
}

export interface ProfileInput {
  name: string
  phone: string
  currentPassword: string
  newPassword: string
}

async function issueSession(user: User): Promise<AuthResult> {
  return { user: toPublicUser(user), token: await createToken(user) }
}

/** Reloads a user after an update and returns the public shape. */
async function reloadPublicUser(userId: number): Promise<PublicUser> {
  const user = await userRepository.findById(userId)
  if (!user) {
    fail('Akun tidak ditemukan', 404)
  }
  return toPublicUser(user)
}

async function login(email: string, password: string): Promise<AuthResult> {
  const user = await userRepository.findByEmail(email.toLowerCase())
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    fail('Email atau kata sandi salah', 401)
  }
  if (!user.is_active) {
    fail('Akun Anda dinonaktifkan. Hubungi admin.', 403)
  }
  return issueSession(user)
}

async function register(input: RegisterInput): Promise<AuthResult> {
  const role = SELF_REGISTER_ROLES.find((allowedRole) => allowedRole === input.role)
  if (!role) {
    fail('Peran tidak valid', 422)
  }

  const email = input.email.toLowerCase()
  if (!isValidEmail(email)) {
    fail('Format email tidak valid', 422)
  }
  if (input.password.length < MIN_PASSWORD_LENGTH) {
    fail(`Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`, 422)
  }
  if (await userRepository.emailExists(email)) {
    fail('Email sudah terdaftar', 409)
  }

  const userId = await userRepository.create({
    role,
    name: input.name,
    email,
    phone: input.phone,
    passwordHash: await hashPassword(input.password),
  })
  const user = await userRepository.findById(userId)
  return issueSession(user!)
}

async function updateProfile(user: User, input: ProfileInput): Promise<PublicUser> {
  if (input.newPassword !== '') {
    if (!(await verifyPassword(input.currentPassword, user.password_hash))) {
      fail('Kata sandi saat ini salah', 422)
    }
    if (input.newPassword.length < MIN_PASSWORD_LENGTH) {
      fail(`Kata sandi baru minimal ${MIN_PASSWORD_LENGTH} karakter`, 422)
    }
    await userRepository.updatePassword(user.id, await hashPassword(input.newPassword))
  }

  await userRepository.updateProfile(user.id, input.name, input.phone)
  return reloadPublicUser(user.id)
}

/** Sets an uploaded image (see /api/uploads/presign) as the user's avatar. */
async function updateAvatar(user: User, uploadKey: string): Promise<PublicUser> {
  const path = await claimUploadedImage(uploadKey, 'avatars')
  if (await userRepository.avatarInUse(path)) {
    fail('Gagal mengunggah file', 422)
  }

  await userRepository.updateAvatar(user.id, path)
  await deleteUploadedFile(user.avatar)
  return reloadPublicUser(user.id)
}

async function updateBankAccount(user: User, bank: BankAccount): Promise<PublicUser> {
  await userRepository.updateBankAccount(user.id, bank)
  return reloadPublicUser(user.id)
}

export const authService = {
  login,
  register,
  updateProfile,
  updateAvatar,
  updateBankAccount,
}
