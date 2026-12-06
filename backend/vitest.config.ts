import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    env: {
      JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    },
  },
})
