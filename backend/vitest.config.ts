import { defineConfig } from 'vitest/config'

// `npm test` runs unit tests only. `npm run test:integration` (--mode integration) runs test/integration against a real MySQL.
export default defineConfig(({ mode }) => {
  const integration = mode === 'integration'
  return {
    test: {
      include: integration ? ['test/integration/**/*.test.ts'] : ['test/**/*.test.ts'],
      exclude: integration ? [] : ['test/integration/**'],
      fileParallelism: !integration,
      env: {
        JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
      },
    },
  }
})
