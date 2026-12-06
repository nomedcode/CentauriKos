import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { z } from 'zod'

/**
 * Loads a local `.env` file when running outside Lambda (dev server, scripts).
 * Variables that are already set in the environment win.
 */
function loadLocalEnvFiles(): void {
  if (process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return
  }

  const candidates = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '..', '.env')]
  for (const file of candidates) {
    if (existsSync(file)) {
      process.loadEnvFile(file)
    }
  }
}

/** Treats empty strings in the environment as "not set". */
function readRawEnv(): Record<string, string | undefined> {
  const raw: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(process.env)) {
    raw[key] = value === '' ? undefined : value
  }
  return raw
}

const booleanFlag = z
  .string()
  .optional()
  .transform((value) => value === '1' || value === 'true')

const envSchema = z.object({
  PORT: z.coerce.number().int().default(8080),
  APP_ORIGIN: z.string().default('http://localhost:5173'),
  DEMO_MODE: booleanFlag,

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),

  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().default(3306),
  DB_NAME: z.string().default('kost'),
  DB_USER: z.string().default('kost'),
  DB_PASS: z.string().default(''),
  DB_CONNECTION_LIMIT: z.coerce.number().int().positive().default(5),
  DB_SSL: booleanFlag,

  /** Init Lambda only: folder with regions.sql, schema.sql and migrations/ (defaults to next to the bundle). */
  DATABASE_DIR: z.string().optional(),

  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  UPLOADS_DIR: z.string().default(resolve(process.cwd(), 'uploads')),
  S3_BUCKET: z.string().optional(),
  AWS_REGION: z.string().optional(),

  ADMIN_EMAIL: z.string().default('admin@kost.local'),
  ADMIN_PASSWORD: z.string().default('admin12345'),
  /** Password for the seeded demo accounts. Deployments use a generated one. */
  DEMO_PASSWORD: z.string().default('password123'),

  DOKU_MODE: z.enum(['sandbox', 'production']).default('production'),
  DOKU_CLIENT_ID: z.string().optional(),
  DOKU_SECRET_KEY: z.string().optional(),
  DOKU_PRIVATE_KEY: z.string().optional(),
  DOKU_MERCHANT_ID: z.string().optional(),
  DOKU_TERMINAL_ID: z.string().optional(),
  DOKU_POSTAL_CODE: z.string().optional(),
  DOKU_NOTIFICATION_URL: z.string().optional(),
})

export type Env = z.infer<typeof envSchema>

function loadEnv(): Env {
  loadLocalEnvFiles()

  const result = envSchema.safeParse(readRawEnv())
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`)
  }

  if (result.data.STORAGE_DRIVER === 's3' && !result.data.S3_BUCKET) {
    throw new Error('Invalid environment configuration:\nS3_BUCKET is required when STORAGE_DRIVER=s3')
  }

  return result.data
}

export const env = loadEnv()
