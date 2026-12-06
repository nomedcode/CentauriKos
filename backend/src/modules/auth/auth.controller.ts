import { factory } from '#/helpers/factory.ts'
import { validateJson } from '#/helpers/validation.ts'
import { currentUser } from '#/middleware/require-role.ts'
import { toPublicUser } from '#/modules/users/user.presenter.ts'
import { avatarSchema, bankAccountSchema, loginSchema, profileSchema, registerSchema } from './auth.schemas.ts'
import { authService } from './auth.service.ts'

export const me = factory.createHandlers(async (c) => {
  const user = c.get('user')
  return c.json(user ? toPublicUser(user) : null)
})

export const login = factory.createHandlers(validateJson(loginSchema), async (c) => {
  const input = c.req.valid('json')
  return c.json(await authService.login(input.email, input.password))
})

export const register = factory.createHandlers(validateJson(registerSchema), async (c) => {
  return c.json(await authService.register(c.req.valid('json')))
})

export const updateProfile = factory.createHandlers(validateJson(profileSchema), async (c) => {
  const input = c.req.valid('json')
  const user = await authService.updateProfile(currentUser(c), {
    name: input.name,
    phone: input.phone,
    currentPassword: input.current_password,
    newPassword: input.new_password,
  })
  return c.json(user)
})

export const updateAvatar = factory.createHandlers(validateJson(avatarSchema), async (c) => {
  return c.json(await authService.updateAvatar(currentUser(c), c.req.valid('json').key))
})

export const updateBankAccount = factory.createHandlers(validateJson(bankAccountSchema), async (c) => {
  const input = c.req.valid('json')
  const user = await authService.updateBankAccount(currentUser(c), {
    bankName: input.bank_name,
    bankAccountNo: input.bank_account_no,
    bankAccountName: input.bank_account_name,
  })
  return c.json(user)
})
