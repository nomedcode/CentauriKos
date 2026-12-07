import { afterEach, describe, expect, it, vi } from 'vitest'

async function loadPool(env: Record<string, string>) {
  vi.resetModules()
  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value)
  }
  return import('../src/db/pool.ts')
}

describe('connectionSecurity', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('uses TLS with the RDS CA when DB_SSL is on', async () => {
    const { connectionSecurity } = await loadPool({ DB_SSL: '1', AWS_LAMBDA_FUNCTION_NAME: '' })
    expect(connectionSecurity()).toEqual({ ssl: 'Amazon RDS' })
  })

  it('always uses TLS inside Lambda, even if DB_SSL is missing or mistyped', async () => {
    const { connectionSecurity } = await loadPool({ DB_SSL: 'yes', AWS_LAMBDA_FUNCTION_NAME: 'centaurikos-api' })
    expect(connectionSecurity()).toEqual({ ssl: 'Amazon RDS' })
  })

  it('only allows plaintext RSA key retrieval for a local database without TLS', async () => {
    const { connectionSecurity } = await loadPool({ DB_SSL: '', AWS_LAMBDA_FUNCTION_NAME: '' })
    expect(connectionSecurity()).toEqual({ allowPublicKeyRetrieval: true })
  })
})
