import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { execute, queryValue } from '#/db/query.ts'
import { getStorage } from '#/storage/storage.ts'

/**
 * Gives demo accounts a profile photo: database/demo/avatars/<name>.jpg
 * becomes the avatar of <name>@kost.local (only if that user has none yet).
 */
export async function seedDemoAvatars(demoDir: string): Promise<void> {
  const sourceDir = join(demoDir, 'avatars')
  if (!existsSync(sourceDir)) {
    return
  }

  for (const file of readdirSync(sourceDir).filter((name) => name.endsWith('.jpg'))) {
    const email = basename(file, '.jpg') + '@kost.local'
    const needsAvatar = await queryValue('SELECT id FROM users WHERE email = ? AND avatar IS NULL', [email])
    if (needsAvatar === null) {
      continue
    }

    const key = `uploads/avatars/demo-${file}`
    await getStorage().put(key, readFileSync(join(sourceDir, file)), 'image/jpeg')
    await execute('UPDATE users SET avatar = ? WHERE email = ?', ['/' + key, email])
  }
}
