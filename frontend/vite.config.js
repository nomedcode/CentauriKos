import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const target = process.env.API_PROXY || 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target, changeOrigin: true },
      '/uploads': { target, changeOrigin: true },
    },
  },
})
